const User = require('../models/User');
const Policy = require('../models/Policy');
// populate() needs these schemas registered in this thread too
require('../models/Lob');
require('../models/Carrier');
require('../models/Agent');
require('../models/Account');

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function searchByUsername(req, res) {
  const { username } = req.query;
  if (typeof username !== 'string' || !username.trim()) {
    return res.status(400).json({ error: 'Query parameter "username" is required' });
  }

  const users = await User.find({ firstName: new RegExp(escapeRegex(username.trim()), 'i') })
    .select('firstName email phone')
    .limit(20)
    .lean();
  if (!users.length) return res.status(404).json({ error: 'No user found' });

  const policies = await Policy.find({ userId: { $in: users.map((u) => u._id) } })
    .populate('lobId', 'categoryName')
    .populate('carrierId', 'companyName')
    .populate('agentId', 'name')
    .populate('accountId', 'name')
    .lean();

  res.json({
    count: users.length,
    results: users.map((user) => ({
      user,
      policies: policies.filter((p) => String(p.userId) === String(user._id)),
    })),
  });
}

async function aggregateByUser(req, res) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);

  const [result] = await Policy.aggregate([
    {
      $group: {
        _id: '$userId',
        totalPolicies: { $sum: 1 },
        totalPremium: { $sum: '$premiumAmount' },
        firstStartDate: { $min: '$startDate' },
        lastEndDate: { $max: '$endDate' },
        policyNumbers: { $push: '$policyNumber' },
      },
    },
    { $sort: { totalPolicies: -1, totalPremium: -1, _id: 1 } },
    {
      $facet: {
        total: [{ $count: 'count' }],
        data: [
          { $skip: (page - 1) * limit },
          { $limit: limit },
          { $lookup: { from: User.collection.name, localField: '_id', foreignField: '_id', as: 'user' } },
          { $unwind: '$user' },
          {
            $project: {
              _id: 0,
              userId: '$_id',
              username: '$user.firstName',
              email: '$user.email',
              totalPolicies: 1,
              totalPremium: { $round: ['$totalPremium', 2] },
              firstStartDate: 1,
              lastEndDate: 1,
              policyNumbers: 1,
            },
          },
        ],
      },
    },
  ]);

  res.json({ page, limit, totalUsers: result.total[0]?.count || 0, data: result.data });
}

module.exports = { searchByUsername, aggregateByUser };
