const Agent = require('../models/Agent');
const User = require('../models/User');
const Account = require('../models/Account');
const Lob = require('../models/Lob');
const Carrier = require('../models/Carrier');
const Policy = require('../models/Policy');

const BATCH_SIZE = 500;
const REQUIRED = ['firstname', 'policy_number', 'category_name', 'company_name'];

const toDate = (text) => {
  const date = new Date(text);
  return text && !Number.isNaN(date.getTime()) ? date : undefined;
};
const toNumber = (text) => {
  const number = Number(text);
  return text && Number.isFinite(number) ? number : undefined;
};

// Empty cells are dropped, so they never overwrite existing data.
const clean = (object) =>
  Object.fromEntries(Object.entries(object).filter(([, v]) => v !== undefined && v !== ''));

const userKey = (email, firstName) => `${email}|${firstName}`;
const userEmail = (row) => (row.email || '').toLowerCase();

async function bulkUpsert(Model, operations) {
  let inserted = 0;
  for (let i = 0; i < operations.length; i += BATCH_SIZE) {
    const result = await Model.bulkWrite(operations.slice(i, i + BATCH_SIZE), { ordered: false });
    inserted += result.upsertedCount;
  }
  return inserted;
}

const upsert = (filter, data) => ({
  updateOne: {
    filter,
    update: Object.keys(data).length ? { $set: data } : { $setOnInsert: filter },
    upsert: true,
  },
});

// Upserts unique names and returns a Map of name -> _id.
async function saveNames(Model, field, names) {
  const unique = [...new Set(names.filter(Boolean))];
  const inserted = await bulkUpsert(Model, unique.map((name) => upsert({ [field]: name }, {})));
  const docs = await Model.find({ [field]: { $in: unique } }).lean();
  return { ids: new Map(docs.map((d) => [d[field], d._id])), inserted };
}

async function importRows(allRows) {
  const rows = allRows.filter((row) => REQUIRED.every((column) => row[column]));
  if (!rows.length) {
    const error = new Error(`No valid rows found. Required columns: ${REQUIRED.join(', ')}`);
    error.status = 422;
    throw error;
  }

  // Make sure unique indexes exist before inserting.
  await Promise.all([Agent, User, Account, Lob, Carrier, Policy].map((m) => m.init()));

  // 1. Independent collections
  const agents = await saveNames(Agent, 'name', rows.map((r) => r.agent));
  const lobs = await saveNames(Lob, 'categoryName', rows.map((r) => r.category_name));
  const carriers = await saveNames(Carrier, 'companyName', rows.map((r) => r.company_name));

  // 2. Users
  const userRows = new Map(rows.map((r) => [userKey(userEmail(r), r.firstname), r]));
  const usersInserted = await bulkUpsert(User, [...userRows.values()].map((r) =>
    upsert(
      { email: userEmail(r), firstName: r.firstname },
      clean({
        dob: toDate(r.dob),
        address: r.address,
        city: r.city,
        state: r.state,
        zipCode: r.zip,
        phone: r.phone,
        gender: r.gender,
        userType: r.userType,
      })
    )
  ));
  const users = await User.find({ firstName: { $in: rows.map((r) => r.firstname) } })
    .select('email firstName')
    .lean();
  const userIds = new Map(users.map((u) => [userKey(u.email, u.firstName), u._id]));
  const userIdOf = (r) => userIds.get(userKey(userEmail(r), r.firstname));

  // 3. Accounts (need userId)
  const accountOps = new Map();
  for (const r of rows.filter((row) => row.account_name)) {
    const userId = userIdOf(r);
    accountOps.set(`${userId}|${r.account_name}`, upsert({ name: r.account_name, userId }, {}));
  }
  const accountsInserted = await bulkUpsert(Account, [...accountOps.values()]);
  const accounts = await Account.find({ userId: { $in: [...userIds.values()] } }).lean();
  const accountIds = new Map(accounts.map((a) => [`${a.userId}|${a.name}`, a._id]));

  // 4. Policies (need all the ids above)
  const policiesInserted = await bulkUpsert(Policy, rows.map((r) => {
    const userId = userIdOf(r);
    return upsert(
      { policyNumber: r.policy_number },
      clean({
        startDate: toDate(r.policy_start_date),
        endDate: toDate(r.policy_end_date),
        premiumAmount: toNumber(r.premium_amount),
        policyType: r.policy_type,
        lobId: lobs.ids.get(r.category_name),
        carrierId: carriers.ids.get(r.company_name),
        userId,
        agentId: agents.ids.get(r.agent),
        accountId: accountIds.get(`${userId}|${r.account_name}`),
      })
    );
  }));

  return {
    totalRows: allRows.length,
    skippedRows: allRows.length - rows.length,
    inserted: {
      agents: agents.inserted,
      users: usersInserted,
      accounts: accountsInserted,
      categories: lobs.inserted,
      carriers: carriers.inserted,
      policies: policiesInserted,
    },
  };
}

module.exports = { importRows };
