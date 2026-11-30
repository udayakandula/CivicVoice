import { Complaint } from '../models/Complaint.js';

export async function getComplaintAnalytics({ includeDemo = true, departmentId = null } = {}) {
  const match = {};
  if (!includeDemo) {
    match.isDemo = false;
  }
  if (departmentId) {
    match.department = departmentId;
  }

  const [byStatus, byCategory, byPriority, recordBreakdown] = await Promise.all([
    Complaint.aggregate([
      { $match: match },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Complaint.aggregate([
      { $match: match },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
    Complaint.aggregate([
      { $match: match },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]),
    Complaint.aggregate([
      { $match: departmentId ? { department: departmentId } : {} },
      { $group: { _id: '$isDemo', count: { $sum: 1 } } },
    ]),
  ]);

  const toMap = (rows) =>
    rows.reduce((acc, row) => {
      if (row._id) acc[row._id] = row.count;
      return acc;
    }, {});

  const statusMap = toMap(byStatus);
  const total = Object.values(statusMap).reduce((sum, n) => sum + n, 0);
  const openCount =
    (statusMap.Submitted || 0) +
    (statusMap['Under Review'] || 0) +
    (statusMap.Assigned || 0) +
    (statusMap['In Progress'] || 0) +
    (statusMap.Reopened || 0);
  const resolvedCount = (statusMap.Resolved || 0) + (statusMap.Closed || 0);

  const realCount = recordBreakdown.find((r) => r._id === false)?.count || 0;
  const demoCount = recordBreakdown.find((r) => r._id === true)?.count || 0;

  return {
    total,
    openCount,
    resolvedCount,
    resolutionRatePercent: total > 0 ? Math.round((resolvedCount / total) * 100) : 0,
    byStatus: statusMap,
    byCategory: toMap(byCategory),
    byPriority: toMap(byPriority),
    recordSeparation: {
      realCitizenComplaints: realCount,
      demoSeedComplaints: demoCount,
      includeDemo,
    },
  };
}
