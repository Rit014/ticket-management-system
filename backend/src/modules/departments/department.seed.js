import Department from "./department.model.js";

const defaults = [
  { name: "Technical Support", description: "Product and technical issues" },
  { name: "Billing", description: "Invoices and payments" },
  { name: "General Enquiries", description: "Everything else" },
];

export const seedDepartments = async () => {
  if ((await Department.countDocuments()) > 0) return;
  await Department.insertMany(defaults);
  console.log("Default departments created");
};