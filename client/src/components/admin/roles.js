/** Staff roles, strongest first. Same names and order as Role.java on the server. */
export const ROLES = {
  ROLE_SUPER_ADMIN: { code: 'S', label: 'Super admin', help: 'Everything, including administrators and the activity log. Created on the server only.' },
  ROLE_ADMIN: { code: 'A', label: 'Administrator', help: 'Runs the business: settings, inquiries, reports, cancelled invoices, and the accounts below.' },
  ROLE_MANAGER: { code: 'M', label: 'Sales manager', help: 'Leads a field team: sees and approves the plans, visits, orders and claims of everyone below.' },
  ROLE_MR: { code: 'R', label: 'Medical representative', help: 'Own doctors, customers, visits, orders, samples and claims.' },
  ROLE_QUALITY: { code: 'Q', label: 'Quality', help: 'Approves or rejects materials and batches, and blocks batches for a recall.' },
  ROLE_PRODUCTION: { code: 'P', label: 'Production', help: 'Receives materials and records production batches.' },
  ROLE_BILLING: { code: 'B', label: 'Billing', help: 'Stock, customers, orders and invoices; finance check of claims and schemes.' },
  ROLE_EDITOR: { code: 'E', label: 'Editor', help: 'Website content: products, dealers, news, gallery, media and jobs.' },
};

/** Roles this role may create, change and delete. The server checks the same rule. */
export const managedBy = (role) => ({
  ROLE_SUPER_ADMIN: ['ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_MR', 'ROLE_QUALITY', 'ROLE_PRODUCTION', 'ROLE_BILLING', 'ROLE_EDITOR'],
  ROLE_ADMIN: ['ROLE_MANAGER', 'ROLE_MR', 'ROLE_QUALITY', 'ROLE_PRODUCTION', 'ROLE_BILLING', 'ROLE_EDITOR'],
}[role] || []);

/** The role together with the additional ones */
export const rolesOf = (account) => [account.role, ...(account.extraRoles || [])];
/** codes: the letters above, e.g. 'SAB' */
export const hasRole = (account, codes) => Boolean(account) && rolesOf(account).some((r) => codes.includes(ROLES[r].code));
/** Where a person starts after signing in */
export const startPage = (account, settings = {}) => {
  if (hasRole(account, 'SAEB')) return null; // the dashboard
  if (hasRole(account, 'PQ')) return '/admin/production';
  if (settings.module_field === 'false') return '/admin/customers';
  return hasRole(account, 'M') ? '/admin/approvals' : '/admin/field';
};
