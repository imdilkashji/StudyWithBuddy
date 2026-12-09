import { CodeExample, TraceResponse } from '../types/codeVisualizer';

// Import verified precomputed traces from scratch generator
const PRECOMPUTED_DATA: Record<string, any> = require('./precomputedTraces.json');

export const CODE_EXAMPLES: CodeExample[] = [
  {
    id: 'c-palindrome',
    title: 'C: Palindrome Checker',
    language: 'c',
    description: 'Reverse an integer using while loop and modulo arithmetic, then check equality with original.',
    source_code: `#include <stdio.h>

int main() {
    int n, temp, rev = 0;
    printf("Enter a number: ");
    scanf("%d", &n);
    temp = n;
    while (temp > 0) {
        rev = rev * 10 + temp % 10;
        temp = temp / 10;
    }
    if (rev == n)
        printf("%d is a palindrome\\n", n);
    else
        printf("%d is not a palindrome\\n", n);
    return 0;
}`,
    default_stdin: '121',
    expected_output: '121 is a palindrome',
    precomputedTrace: PRECOMPUTED_DATA['c-palindrome'] as TraceResponse,
  },
  {
    id: 'python-palindrome',
    title: 'Python: Palindrome Checker',
    language: 'python',
    description: 'Reverse an integer using while loop and modulo arithmetic in Python.',
    source_code: `n = int(input("Enter a number: "))
temp = n
rev = 0

while temp > 0:
    rev = rev * 10 + temp % 10
    temp = temp // 10

if rev == n:
    print(f"{n} is a palindrome")
else:
    print(f"{n} is not a palindrome")`,
    default_stdin: '121',
    expected_output: '121 is a palindrome',
    precomputedTrace: PRECOMPUTED_DATA['python-palindrome'] as TraceResponse,
  },
  {
    id: 'c-factorial',
    title: 'C: Factorial (Recursive Call Stack)',
    language: 'c',
    description: 'Calculate factorial recursively to observe stack frame allocation, parameter passing, and unwinding.',
    source_code: `#include <stdio.h>

int factorial(int n) {
    if (n <= 1)
        return 1;
    return n * factorial(n - 1);
}

int main() {
    int n = 5;
    int result = factorial(n);
    printf("Factorial of %d = %d\\n", n, result);
    return 0;
}`,
    default_stdin: '',
    expected_output: 'Factorial of 5 = 120',
    precomputedTrace: PRECOMPUTED_DATA['c-factorial'] as TraceResponse,
  },
  {
    id: 'c-matrix-mult',
    title: 'C: 2D Matrix (Bounded Traversal)',
    language: 'c',
    description: 'Traverse 2x2 matrix with bounds protection, demonstrating nested loop boundary checks.',
    source_code: `#include <stdio.h>

int main() {
    int mat[2][2] = {{1, 2}, {3, 4}};
    int sum = 0;
    for (int i = 0; i < 2; i++) {
        for (int j = 0; j < 2; j++) {
            sum += mat[i][j];
            printf("mat[%d][%d]=%d sum=%d\\n", i, j, mat[i][j], sum);
        }
    }
    printf("Total sum = %d\\n", sum);
    return 0;
}`,
    default_stdin: '',
    expected_output: 'Total sum = 10',
  },
  {
    id: 'c-fibonacci',
    title: 'C: Fibonacci Series',
    language: 'c',
    description: 'Generate Fibonacci terms sequentially using multiple iterative state updates.',
    source_code: `#include <stdio.h>

int main() {
    int n = 6, t1 = 0, t2 = 1, next_term;
    printf("Fibonacci Series: ");
    for (int i = 1; i <= n; ++i) {
        printf("%d ", t1);
        next_term = t1 + t2;
        t1 = t2;
        t2 = next_term;
    }
    printf("\\n");
    return 0;
}`,
    default_stdin: '',
    expected_output: 'Fibonacci Series: 0 1 1 2 3 5',
  },
  {
    id: 'c-prime',
    title: 'C: Prime Number Check',
    language: 'c',
    description: 'Check divisibility up to n / 2 with early break optimization on first divisor.',
    source_code: `#include <stdio.h>

int main() {
    int n = 13, is_prime = 1;
    for (int i = 2; i <= n / 2; ++i) {
        if (n % i == 0) {
            is_prime = 0;
            break;
        }
    }
    if (is_prime)
        printf("%d is prime\\n", n);
    else
        printf("%d is not prime\\n", n);
    return 0;
}`,
    default_stdin: '',
    expected_output: '13 is prime',
  },
];
