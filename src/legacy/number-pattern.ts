export const questions = [
  {
    pattern: '2, 4, 6, ?',
    options: [7, 8, 10, 12],
    answer: 8,
    explanation: 'Add 2 each time.',
  },
  {
    pattern: '3, 6, 12, ?',
    options: [15, 18, 24, 36],
    answer: 24,
    explanation: 'Double each number.',
  },
  {
    pattern: '1, 4, 9, ?',
    options: [12, 14, 16, 18],
    answer: 16,
    explanation: 'The squares of 1, 2, 3, 4.',
  },
  {
    pattern: '2, 5, 10, 17, ?',
    options: [24, 25, 26, 28],
    answer: 26,
    explanation: 'Add 3, then 5, then 7, then 9.',
  },
  {
    pattern: '1, 1, 2, 3, 5, ?',
    options: [6, 7, 8, 10],
    answer: 8,
    explanation: 'Add the previous two numbers.',
  },
]
export function evaluateAnswer(question: number, answer: number) {
  return questions[question].answer === answer
}
