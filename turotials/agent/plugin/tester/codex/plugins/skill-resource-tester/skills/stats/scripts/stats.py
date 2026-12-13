"""统计 JSON 数值数组，仅依赖 Python 标准库。"""

import argparse
import json
import math


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("numbers", help="非空 JSON 数值数组，例如 '[10,20,30]'")
    args = parser.parse_args()
    try:
        numbers = json.loads(args.numbers)
        if not isinstance(numbers, list) or not numbers:
            raise ValueError("输入必须是非空 JSON 数组")
        if any(type(n) not in (int, float) or not math.isfinite(n) for n in numbers):
            raise ValueError("数组元素必须是有限数值，不能包含布尔值或字符串")
        total = math.fsum(numbers)
        result = {
            "count": len(numbers),
            "sum": total,
            "average": round(total / len(numbers), 4),
        }
        print(json.dumps(result, allow_nan=False))
    except (ValueError, OverflowError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
