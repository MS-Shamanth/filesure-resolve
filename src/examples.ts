// Public example links contain only these fixed keys. Typed queries stay in memory.
export type Example = {
  id: string;
  label: string;
  input: string;
  state?: string;
  status?: string;
};
export type Scenario = {
  title: string;
  question: string;
  description: string;
  choices: Example[];
};
export const scenarios: Scenario[] = [
  {
    title: "Invoice check",
    question: "Does the old name belong to this CIN?",
    description:
      "An invoice can carry a former name. Compare it with both names on the registration before copying the number.",
    choices: [
      {
        id: "conflict",
        label: "Original invoice",
        input: "Harbourly Trading Pvt Ltd (CIN: U16488 TG 1997 PTC 100685)",
      },
      {
        id: "agreement",
        label: "Change the CIN",
        input: "Harbourly Trading Pvt Ltd (CIN: U98736 TG 2000 PTC 157129)",
      },
      {
        id: "uncertain",
        label: "Only part of the name",
        input: "Harbourly (CIN: U16488 TG 1997 PTC 100685)",
      },
    ],
  },
  {
    title: "Same name",
    question: "Which Manthan Logistics is it?",
    description:
      "Two spelling mistakes still leave several candidates. Narrow the search and compare the incorporation dates and former names.",
    choices: [
      { id: "typo", label: "All states", input: "Manthna Logistcs Pvt Ltd" },
      {
        id: "twins",
        label: "Telangana · Active",
        input: "Manthna Logistcs Pvt Ltd",
        state: "Telangana",
        status: "Active",
      },
    ],
  },
  {
    title: "Former names",
    question: "Who has used this name?",
    description:
      "A company can change its name. An exact match today can also be a former name on another registration.",
    choices: [
      {
        id: "history",
        label: "Search the name",
        input: "Indrayani Healthcare Pvt Ltd",
      },
      {
        id: "history-west",
        label: "West Bengal",
        input: "Indrayani Healthcare Pvt Ltd",
        state: "West Bengal",
      },
    ],
  },
  {
    title: "One wrong digit",
    question: "Is a close number safe to copy?",
    description:
      "The two numbers differ by one digit. Check the original document before using a suggested number.",
    choices: [
      { id: "digit", label: "Last digit 6", input: "U16488TG1997PTC100686" },
      { id: "correct", label: "Last digit 5", input: "U16488TG1997PTC100685" },
    ],
  },
  {
    title: "Legal name",
    question: "Can one word change the company?",
    description:
      "Keep the CIN fixed. Removing “India” from the registered name points to a different set of companies. Abbreviations such as Pvt and Ltd are safe to expand.",
    choices: [
      {
        id: "qualifier",
        label: "Without India",
        input: "Manthan Logistics Pvt Ltd U42931RJ2008PTC175761",
      },
      {
        id: "full",
        label: "With India",
        input: "Manthan Logistics India Pvt Ltd U42931RJ2008PTC175761",
      },
    ],
  },
];
export function lookupExample(key: string | null) {
  return scenarios.flatMap((s) => s.choices).find((item) => item.id === key);
}
