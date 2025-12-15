import { db } from './firebase';
import { 
  collection, 
  getDocs, 
  query, 
  where,
  orderBy,
  limit as firestoreLimit,
  doc,
  setDoc,
  getDoc
} from 'firebase/firestore';
import moment from 'moment';

/**
 * Reporting Service
 * Provides aggregated data, KPIs, and analytics for all roles
 */
export const ReportsService = {
  /**
   * Get summary statistics for a given date range
   */
  async getSummary(startDate, endDate, factoryId = null) {
    try {
      const logs = await this.getLogsInRange(startDate, endDate, factoryId);
      const workers = await this.getWorkers(factoryId);
      const factories = await this.getFactories();
      
      const totalRevenue = logs.reduce((sum, log) => sum + (log.amount_PKR || 0), 0);
      const pendingApprovals = logs.filter(log => !log.approved).length;
      const approvedLogs = logs.filter(log => log.approved).length;
      const approvedRevenue = logs
        .filter(log => log.approved)
        .reduce((sum, log) => sum + (log.amount_PKR || 0), 0);
      
      return {
        totalLogs: logs.length,
        totalRevenue,
        approvedRevenue,
        pendingRevenue: totalRevenue - approvedRevenue,
        pendingApprovals,
        approvedLogs,
        averagePerLog: logs.length > 0 ? totalRevenue / logs.length : 0,
        totalWorkers: workers.length,
        totalFactories: factoryId ? 1 : factories.length,
        activeWorkers: this.getActiveWorkerCount(logs),
        startDate,
        endDate
      };
    } catch (error) {
      console.error('Error getting summary:', error);
      throw error;
    }
  },

  /**
   * Get owner-specific analytics
   */
  async getOwnerAnalytics(range = 'monthly') {
    try {
      const { startDate, endDate } = this.getDateRange(range);
      const logs = await this.getLogsInRange(startDate, endDate);
      const factories = await this.getFactories();
      const allWorkers = await this.getWorkers();
      const pendingManagers = await this.getPendingManagers();
      
      const summary = await this.getSummary(startDate, endDate);
      
      // Factory performance
      const factoryPerformance = this.aggregateByFactory(logs, factories);
      
      // Revenue trends (daily for last 30 days)
      const revenueTrends = this.calculateRevenueTrends(logs, range);
      
      // Top performing workers
      const topWorkers = this.getTopWorkers(logs, allWorkers, 5);
      
      // Approval metrics
      const approvalMetrics = this.getApprovalMetrics(logs);
      
      return {
        summary,
        factoryPerformance,
        revenueTrends,
        topWorkers,
        approvalMetrics,
        pendingManagersCount: pendingManagers.length,
        range
      };
    } catch (error) {
      console.error('Error getting owner analytics:', error);
      throw error;
    }
  },

  /**
   * Get manager-specific analytics (factory-specific)
   */
  async getManagerAnalytics(factoryId, range = 'monthly') {
    try {
      const { startDate, endDate } = this.getDateRange(range);
      const logs = await this.getLogsInRange(startDate, endDate, factoryId);
      const workers = await this.getWorkers(factoryId);
      
      const summary = await this.getSummary(startDate, endDate, factoryId);
      
      // Worker productivity
      const workerProductivity = this.calculateWorkerProductivity(logs, workers);
      
      // Revenue trends
      const revenueTrends = this.calculateRevenueTrends(logs, range);
      
      // Work type distribution
      const workTypeDistribution = this.getWorkTypeDistribution(logs);
      
      // Pending vs approved ratio
      const approvalMetrics = this.getApprovalMetrics(logs);
      
      return {
        summary,
        workerProductivity,
        revenueTrends,
        workTypeDistribution,
        approvalMetrics,
        range
      };
    } catch (error) {
      console.error('Error getting manager analytics:', error);
      throw error;
    }
  },

  /**
   * Get logs within a date range
   */
  async getLogsInRange(startDate, endDate, factoryId = null) {
    try {
      let q = collection(db, 'daily_logs');
      const conditions = [
        where('date', '>=', startDate),
        where('date', '<=', endDate)
      ];
      
      if (factoryId) {
        conditions.push(where('factory_id', '==', factoryId));
      }
      
      q = query(q, ...conditions);
      const snapshot = await getDocs(q);
      
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
    } catch (error) {
      console.error('Error getting logs in range:', error);
      return [];
    }
  },

  /**
   * Get all workers or factory-specific workers
   */
  async getWorkers(factoryId = null) {
    try {
      let q = collection(db, 'workers');
      
      if (factoryId) {
        q = query(q, where('factory_id', '==', factoryId));
      }
      
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
    } catch (error) {
      console.error('Error getting workers:', error);
      return [];
    }
  },

  /**
   * Get all factories
   */
  async getFactories() {
    try {
      const snapshot = await getDocs(collection(db, 'factories'));
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
    } catch (error) {
      console.error('Error getting factories:', error);
      return [];
    }
  },

  /**
   * Get pending managers
   */
  async getPendingManagers() {
    try {
      const q = query(
        collection(db, 'users'),
        where('role', '==', 'manager_pending'),
        where('status', '==', 'pending')
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
    } catch (error) {
      console.error('Error getting pending managers:', error);
      return [];
    }
  },

  /**
   * Calculate date range based on range type
   */
  getDateRange(range) {
    const today = moment();
    let startDate, endDate;
    
    switch (range) {
      case 'daily':
        startDate = today.format('YYYY-MM-DD');
        endDate = today.format('YYYY-MM-DD');
        break;
      case 'weekly':
        startDate = today.startOf('week').format('YYYY-MM-DD');
        endDate = today.endOf('week').format('YYYY-MM-DD');
        break;
      case 'monthly':
        startDate = today.startOf('month').format('YYYY-MM-DD');
        endDate = today.endOf('month').format('YYYY-MM-DD');
        break;
      case 'quarterly':
        startDate = today.startOf('quarter').format('YYYY-MM-DD');
        endDate = today.endOf('quarter').format('YYYY-MM-DD');
        break;
      case 'yearly':
        startDate = today.startOf('year').format('YYYY-MM-DD');
        endDate = today.endOf('year').format('YYYY-MM-DD');
        break;
      default:
        startDate = today.startOf('month').format('YYYY-MM-DD');
        endDate = today.endOf('month').format('YYYY-MM-DD');
    }
    
    return { startDate, endDate };
  },

  /**
   * Get count of unique active workers
   */
  getActiveWorkerCount(logs) {
    const uniqueWorkerIds = new Set(logs.map(log => log.worker_id));
    return uniqueWorkerIds.size;
  },

  /**
   * Aggregate logs by factory
   */
  aggregateByFactory(logs, factories) {
    const factoryMap = {};
    
    factories.forEach(factory => {
      factoryMap[factory.id] = {
        id: factory.id,
        name: factory.name,
        location: factory.location,
        totalRevenue: 0,
        totalLogs: 0,
        approvedRevenue: 0,
        pendingRevenue: 0,
        approvedLogs: 0,
        pendingLogs: 0
      };
    });
    
    logs.forEach(log => {
      if (factoryMap[log.factory_id]) {
        const factory = factoryMap[log.factory_id];
        factory.totalRevenue += log.amount_PKR || 0;
        factory.totalLogs += 1;
        
        if (log.approved) {
          factory.approvedRevenue += log.amount_PKR || 0;
          factory.approvedLogs += 1;
        } else {
          factory.pendingRevenue += log.amount_PKR || 0;
          factory.pendingLogs += 1;
        }
      }
    });
    
    return Object.values(factoryMap).sort((a, b) => b.totalRevenue - a.totalRevenue);
  },

  /**
   * Calculate revenue trends over time
   */
  calculateRevenueTrends(logs, range) {
    const trends = {};
    
    logs.forEach(log => {
      const date = log.date;
      if (!trends[date]) {
        trends[date] = {
          date,
          revenue: 0,
          logs: 0,
          approved: 0,
          pending: 0
        };
      }
      
      trends[date].revenue += log.amount_PKR || 0;
      trends[date].logs += 1;
      
      if (log.approved) {
        trends[date].approved += log.amount_PKR || 0;
      } else {
        trends[date].pending += log.amount_PKR || 0;
      }
    });
    
    return Object.values(trends).sort((a, b) => a.date.localeCompare(b.date));
  },

  /**
   * Get top performing workers
   */
  getTopWorkers(logs, workers, limit = 5) {
    const workerMap = {};
    
    logs.forEach(log => {
      if (!workerMap[log.worker_id]) {
        workerMap[log.worker_id] = {
          id: log.worker_id,
          name: log.worker_name,
          totalRevenue: 0,
          totalLogs: 0,
          approvedRevenue: 0,
          averagePerLog: 0
        };
      }
      
      const worker = workerMap[log.worker_id];
      worker.totalRevenue += log.amount_PKR || 0;
      worker.totalLogs += 1;
      
      if (log.approved) {
        worker.approvedRevenue += log.amount_PKR || 0;
      }
    });
    
    // Calculate averages
    Object.values(workerMap).forEach(worker => {
      worker.averagePerLog = worker.totalLogs > 0 ? worker.totalRevenue / worker.totalLogs : 0;
    });
    
    return Object.values(workerMap)
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .slice(0, limit);
  },

  /**
   * Calculate worker productivity
   */
  calculateWorkerProductivity(logs, workers) {
    const workerMap = {};
    
    workers.forEach(worker => {
      workerMap[worker.id] = {
        id: worker.id,
        name: worker.name,
        designation: worker.designation,
        totalRevenue: 0,
        totalLogs: 0,
        approvedLogs: 0,
        pendingLogs: 0,
        averagePerLog: 0,
        efficiency: 0
      };
    });
    
    logs.forEach(log => {
      if (workerMap[log.worker_id]) {
        const worker = workerMap[log.worker_id];
        worker.totalRevenue += log.amount_PKR || 0;
        worker.totalLogs += 1;
        
        if (log.approved) {
          worker.approvedLogs += 1;
        } else {
          worker.pendingLogs += 1;
        }
      }
    });
    
    // Calculate metrics
    Object.values(workerMap).forEach(worker => {
      worker.averagePerLog = worker.totalLogs > 0 ? worker.totalRevenue / worker.totalLogs : 0;
      worker.efficiency = worker.totalLogs > 0 ? (worker.approvedLogs / worker.totalLogs) * 100 : 0;
    });
    
    return Object.values(workerMap)
      .filter(worker => worker.totalLogs > 0)
      .sort((a, b) => b.totalRevenue - a.totalRevenue);
  },

  /**
   * Get work type distribution
   */
  getWorkTypeDistribution(logs) {
    const distribution = {};
    
    logs.forEach(log => {
      const workType = log.nature_of_work || 'Unknown';
      if (!distribution[workType]) {
        distribution[workType] = {
          type: workType,
          count: 0,
          totalRevenue: 0
        };
      }
      
      distribution[workType].count += 1;
      distribution[workType].totalRevenue += log.amount_PKR || 0;
    });
    
    return Object.values(distribution)
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .slice(0, 10); // Top 10 work types
  },

  /**
   * Get approval metrics
   */
  getApprovalMetrics(logs) {
    const total = logs.length;
    const approved = logs.filter(log => log.approved).length;
    const pending = total - approved;
    const approvalRate = total > 0 ? (approved / total) * 100 : 0;
    
    const approvedRevenue = logs
      .filter(log => log.approved)
      .reduce((sum, log) => sum + (log.amount_PKR || 0), 0);
    
    const pendingRevenue = logs
      .filter(log => !log.approved)
      .reduce((sum, log) => sum + (log.amount_PKR || 0), 0);
    
    return {
      total,
      approved,
      pending,
      approvalRate,
      approvedRevenue,
      pendingRevenue
    };
  },

  /**
   * Export data to CSV format
   */
  exportToCSV(logs, type = 'detailed') {
    let csvContent = '';
    
    if (type === 'detailed') {
      csvContent = 'Date,Worker,Factory,Work Description,Amount (PKR),Status\n';
      logs.forEach(log => {
        const status = log.approved ? 'Approved' : 'Pending';
        csvContent += `${log.date},"${log.worker_name}","${log.factory_name}","${log.nature_of_work}",${log.amount_PKR},${status}\n`;
      });
    } else if (type === 'summary') {
      const workerSummary = this.getTopWorkers(logs, [], logs.length);
      csvContent = 'Worker,Total Revenue (PKR),Total Logs,Approved Revenue (PKR),Average Per Log (PKR)\n';
      workerSummary.forEach(worker => {
        csvContent += `"${worker.name}",${worker.totalRevenue},${worker.totalLogs},${worker.approvedRevenue},${worker.averagePerLog.toFixed(2)}\n`;
      });
    }
    
    return csvContent;
  },

  /**
   * Create/Update report snapshot for caching
   */
  async createReportSnapshot(userId, role, range, data) {
    try {
      const snapshotId = `${userId}_${range}_${moment().format('YYYY-MM-DD')}`;
      
      await setDoc(doc(db, 'report_snapshots', snapshotId), {
        userId,
        role,
        range,
        data,
        createdAt: new Date().toISOString(),
        expiresAt: moment().add(1, 'hour').toISOString()
      });
      
      return { success: true, snapshotId };
    } catch (error) {
      console.error('Error creating report snapshot:', error);
      return { success: false, error };
    }
  },

  /**
   * Get cached report snapshot
   */
  async getReportSnapshot(userId, range) {
    try {
      const snapshotId = `${userId}_${range}_${moment().format('YYYY-MM-DD')}`;
      const snapshotDoc = await getDoc(doc(db, 'report_snapshots', snapshotId));
      
      if (snapshotDoc.exists()) {
        const snapshot = snapshotDoc.data();
        
        // Check if snapshot is expired
        if (moment(snapshot.expiresAt).isAfter(moment())) {
          return { success: true, data: snapshot.data };
        }
      }
      
      return { success: false, error: 'Snapshot not found or expired' };
    } catch (error) {
      console.error('Error getting report snapshot:', error);
      return { success: false, error };
    }
  }
};
