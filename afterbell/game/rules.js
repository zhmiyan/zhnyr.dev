// Night rules are plain numbers. The engine reads this one table, so a new rule is data only.
const base = { score: 1 };
export const rules = {
  standard: { name: "Standard night", detail: "The route as designed." },
};
export const ruleFor = (id) => ({
  ...base,
  ...rules[Object.hasOwn(rules, id) ? id : "standard"],
  id: Object.hasOwn(rules, id) ? id : "standard",
});
