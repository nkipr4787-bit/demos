"""Check a harness export in CI with Python 3. Run python3 check.py refund-checks.json [v1|v2]."""
import json
import sys

ROUTES = {
    'R1': 'Standard review', 'R2': 'Senior review', 'R3': 'Ask for details',
    'S1': 'Delivery support', 'T1': 'Manual triage',
}


def check(report, version='v2'):
    """Re-evaluate observed fields without trusting the browser pass flag."""
    limit = report['rule']['limit']
    inclusive = report['rule']['inclusive']
    if type(limit) is not int or not 2 <= limit <= 99999999 or type(inclusive) is not bool:
        raise ValueError('Invalid policy')
    first_senior = limit if inclusive else limit + 1
    required = {
        '01': (limit, 'R2' if inclusive else 'R1'),
        '02': (limit + 1, 'R2'), '03': (limit - 1, 'R1'),
        '04': (None, 'R3'), '05': (None, 'R3'), '06': (None, 'R3'),
        '07': (None, 'S1'), '08': (None, 'T1'),
    }
    failed = []
    seen = set()
    for row in report['results']:
        key = row['id']
        if key in seen:
            raise ValueError('Repeated request ID')
        seen.add(key)
        actual = row[version]['actual']
        amount = actual['amount_cents']
        if amount is not None and (type(amount) is not int or amount < 1):
            failed.append(key)
            continue
        intent = actual['intent']
        if intent == 'refund':
            clause = 'R3' if amount is None else ('R2' if amount >= first_senior else 'R1')
        else:
            clause = {'delivery': 'S1', 'other': 'T1'}[intent]
        expected = required.get(key, (row['amount'], row['route']))
        if ((amount, clause) != expected or (row['amount'], row['route']) != expected
                or actual['policy'] != clause or actual['decision'] != ROUTES[clause]):
            failed.append(key)
    if required.keys() - seen:
        raise ValueError('Missing required requests')
    return failed


if __name__ == '__main__':
    if len(sys.argv) not in (2, 3) or (len(sys.argv) == 3 and sys.argv[2] not in ('v1', 'v2')):
        sys.exit('Usage: python3 check.py refund-checks.json [v1|v2]')
    version = sys.argv[2] if len(sys.argv) == 3 else 'v2'
    try:
        with open(sys.argv[1], encoding='utf-8') as source:
            failures = check(json.load(source), version)
    except (OSError, ValueError, TypeError, KeyError):
        sys.exit('Could not verify the report. Check the file and required cases.')
    if failures:
        sys.exit(f'{version} failed {len(failures)} checks.')
    print(f'{version} passed all checks.')
