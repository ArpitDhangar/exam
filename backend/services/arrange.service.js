export const arrangeQuestions = (questions) => {
  const typeOrder = {
    mcq: 1,
    fill_blank: 2,
    true_false: 3,
    match_column: 4,
    very_short: 5,
    short: 6,
    long: 7
  };

  const sorted = questions.sort(
    (a, b) => typeOrder[a.type] - typeOrder[b.type]
  );

  const grouped = {};

  sorted.forEach((q) => {
    if (!grouped[q.type]) grouped[q.type] = [];
    grouped[q.type].push(q);
  });

  return grouped;
};