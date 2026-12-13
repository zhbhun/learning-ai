"""Check installed course plugins and their independent components."""
import json
import os
from pathlib import Path
import selectors
import subprocess
import time
from urllib.parse import urlparse, parse_qs

root = Path(__file__).resolve().parent.parent
codex = os.environ.get('TESTER_CODEX_PATH', 'codex')
process = subprocess.Popen(
    [codex, 'app-server'], cwd=root, text=True, bufsize=1,
    stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
)
selector = selectors.DefaultSelector()
selector.register(process.stdout, selectors.EVENT_READ)
native_forms = []


def request(number, method, params):
    process.stdin.write(json.dumps({'id': number, 'method': method, 'params': params}) + '\n')
    process.stdin.flush()
    deadline = time.monotonic() + 20
    while time.monotonic() < deadline:
        if not selector.select(timeout=1):
            continue
        line = process.stdout.readline()
        if not line:
            raise RuntimeError('Codex app-server exited before replying')
        message = json.loads(line)
        if message.get('method') == 'mcpServer/elicitation/request' and 'id' in message:
            native_forms.append(message['params'])
            process.stdin.write(json.dumps({'id': message['id'], 'result': {'action': 'cancel'}}) + '\n')
            process.stdin.flush()
            continue
        if message.get('id') == number:
            if 'error' in message:
                raise RuntimeError(json.dumps(message['error']))
            return message['result']
    raise TimeoutError(method)


try:
    request(1, 'initialize', {
        'clientInfo': {'name': 'tester-hook-discovery', 'version': '1.0.0'},
        'capabilities': {'experimentalApi': True},
    })
    process.stdin.write(json.dumps({'method': 'initialized'}) + '\n')
    process.stdin.flush()
    expected = {
        'agent-plugin-tester': ('0.1.0', ['agent-plugin-tester:hello'], [], False),
        'codex-plugin-tester': ('0.1.0', ['codex-plugin-tester:hello'], [], False),
        'skill-tester': ('0.2.0', ['skill-tester:report'], [], False),
        'skill-resource-tester': ('0.3.0', ['skill-resource-tester:stats'], [], False),
        'mcp-tester': ('0.4.1', ['mcp-tester:records'], ['records'], False),
        'hook-tester': ('0.5.0', ['hook-tester:hello'], [], True),
        'mcp-app-tester': ('0.20.0', ['mcp-app-tester:setup', 'mcp-app-tester:todo'], ['todo_ui'], False),
        'mcp-http-tester': ('0.1.2', [], ['http_tester'], False),
    }
    courses = {}
    for number, (name, (version, skills, servers, has_hooks)) in enumerate(expected.items(), start=2):
        plugin = request(number, 'plugin/read', {
            'marketplacePath': str(root / '.agents/plugins/marketplace.json'),
            'pluginName': name,
        })['plugin']
        actual = {
            'installed': plugin['summary']['installed'],
            'enabled': plugin['summary']['enabled'],
            'version': plugin['summary']['localVersion'],
            'skills': [skill['name'] for skill in plugin.get('skills', [])],
            'mcp_servers': plugin.get('mcpServers', []),
            'hooks': plugin.get('hooks', []),
        }
        courses[name] = actual
        assert actual['installed'] and actual['enabled'], (name, actual)
        assert actual['version'] == version, (name, actual)
        assert actual['skills'] == skills, (name, actual)
        assert actual['mcp_servers'] == servers, (name, actual)
        assert bool(actual['hooks']) == has_hooks, (name, actual)
        if name == 'mcp-app-tester':
            onboarding = plugin.get('onboardingSkill')
            assert onboarding and onboarding['enabled'], 'Todo onboarding entry missing'
            assert onboarding['name'] == 'mcp-app-tester:setup'
            assert Path(onboarding['path']).is_file()
            assert Path(onboarding['path']).as_posix().endswith('/skills/setup/SKILL.md')
            actual['onboarding_skill'] = onboarding['name']
    result = request(9, 'hooks/list', {'cwds': [str(root)]})
    plugin_id = 'hook-tester@codex-plugin-tester'
    hooks = [hook for item in result.get('data', []) for hook in item.get('hooks', [])
             if hook.get('pluginId') == plugin_id]
    skills_result = request(10, 'skills/list', {'cwds': [str(root)]})
    old_names = ['codex-compat-tester', 'tester', 'tester-codex', 'tester-skills', 'tester-resources', 'tester-records', 'tester-hooks']
    all_skills = [skill for item in skills_result.get('data', []) for skill in item.get('skills', [])]
    stale_skills = [skill['name'] for skill in all_skills if any(skill.get('name', '').startswith(name + ':') for name in old_names)]
    stale_hooks = [hook.get('pluginId') for item in result.get('data', []) for hook in item.get('hooks', [])
                   if hook.get('pluginId') in [name + '@codex-plugin-tester' for name in old_names]]
    assert not stale_skills and not stale_hooks, 'Old course plugin names still active'
    expected_names = {skill for _, skills, _, _ in expected.values() for skill in skills}
    runtime_skills = [skill for item in skills_result.get('data', []) for skill in item.get('skills', [])
                      if skill.get('name') in expected_names]
    assert {skill['name'] for skill in runtime_skills} == expected_names, 'Runtime course Skills missing'
    assert all('/.codex/plugins/cache/codex-plugin-tester/' in skill['path'] for skill in runtime_skills), 'Skills not loaded from installed packages'
    # Use the same app-server requests as native settings and composer mentions.
    # Ephemeral: no model turn or durable user chat is created; all calls are read-only.
    thread = request(11, 'thread/start', {'cwd': str(root), 'ephemeral': True})['thread']['id']
    server = request(12, 'mcpServerStatus/list', {'serverName': 'todo_ui', 'threadId': thread})['data'][0]
    capabilities = server['serverCapabilities']
    extensions = capabilities.get('extensions') or capabilities.get('experimental', {})
    assert extensions.get('openai/mentions') == {'searchTool': 'search_todo_mentions'}
    assert extensions.get('openai/settings') == {'readTool': 'read_todo_settings', 'updateTool': 'update_todo_settings'}
    assert server['serverInfo']['version'] == expected['mcp-app-tester'][0]
    search_tool = server['tools']['search_todo_mentions']
    assert search_tool['annotations']['readOnlyHint']
    assert 'app' in search_tool['_meta']['ui']['visibility']
    settings = request(13, 'mcpServer/tool/call', {'server': 'todo_ui', 'threadId': thread, 'tool': 'read_todo_settings', 'arguments': {}})
    assert not settings.get('isError') and 'values' in settings['structuredContent']
    mentions = request(14, 'mcpServer/tool/call', {'server': 'todo_ui', 'threadId': thread, 'tool': 'search_todo_mentions', 'arguments': {'query': ''}})
    assert not mentions.get('isError')
    items = mentions['structuredContent']['items']
    assert len(items) <= 20
    resolved = False
    if items:
        item = items[0]
        resource = request(15, 'mcpServer/resource/read', {'server': 'todo_ui', 'threadId': thread, 'uri': item['uri']})
        contents = resource.get('contents', resource.get('result', {}).get('contents', []))
        task = json.loads(contents[0]['text'])
        assert item['uri'].endswith('/' + task['task']['id'])
        assert task['kind'] == 'todo_task'
        deep_link = urlparse(task['deep_link'])
        assert deep_link.scheme == 'codex' and deep_link.netloc == 'plugins'
        assert deep_link.path == '/mcp-app-tester@codex-plugin-tester/app/open_todo_app'
        assert parse_qs(deep_link.query)['path'] == ['/tasks/' + task['task']['id']]
        resolved = True
    before_form = request(16, 'mcpServer/tool/call', {'server': 'todo_ui', 'threadId': thread, 'tool': 'read_todo_state', 'arguments': {}, '_meta': {'threadId': thread}})
    assert not before_form.get('isError')
    cancelled = request(17, 'mcpServer/tool/call', {'server': 'todo_ui', 'threadId': thread, 'tool': 'add_todo_with_form', 'arguments': {}, '_meta': {'threadId': thread}})
    assert not cancelled.get('isError'), cancelled
    assert cancelled['structuredContent']['outcome'] == 'cancelled', cancelled
    assert cancelled['structuredContent']['state'] == before_form['structuredContent'], 'Cancel changed Todo data'
    assert len(native_forms) == 1, 'Desktop runtime did not emit exactly one native form request'
    native_form = native_forms[0]
    assert native_form.get('mode') == 'form'
    assert set(native_form['requestedSchema']['properties']) == {'title', 'priority'}
    evidence = {
        'client': subprocess.check_output([codex, '--version'], text=True).strip(),
        'native_extension_calls': {'server_version': server['serverInfo']['version'], 'settings_read': True,
                                   'mention_search': True, 'mention_count': len(items), 'task_resource_read': resolved,
                                   'native_form_cancel': True},
        'courses': courses,
        'runtime_plugin_hooks': hooks,
        'runtime_skills': [{'name': skill['name'], 'path': skill['path']} for skill in runtime_skills],
        'old_course_skills_present': stale_skills,
        'old_course_hooks_present': stale_hooks,
        'project_hook_exists': (root / '.codex/hooks.json').exists(),
        'trust_modified': False,
        'automatic_event_executed': False,
    }
    print(json.dumps(evidence, ensure_ascii=False, indent=2))
    assert not evidence['project_hook_exists'], 'Project Hook fallback still exists'
    assert len(hooks) == 1 and hooks[0]['eventName'] == 'stop', 'Installed plugin Stop Hook not discovered exactly once'
    assert hooks[0]['source'] == 'plugin', 'Hook did not come from installed plugin'
    print(f'PASS: {len(expected)} isolated course plugins and their installed Skills discovered; Stop Hook belongs only to hook-tester.')

finally:
    selector.close()
    process.terminate()
    try:
        process.wait(timeout=3)
    except subprocess.TimeoutExpired:
        process.kill()
        process.wait()
