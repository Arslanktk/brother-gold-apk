import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import { Alert } from 'react-native';
import moment from 'moment';

/**
 * Export utilities for CSV and PDF generation
 */
export const ExportUtils = {
  /**
   * Export data as CSV file
   */
  async exportCSV(csvContent, filename = 'report') {
    try {
      const fileUri = FileSystem.documentDirectory + `${filename}_${moment().format('YYYY-MM-DD_HHmmss')}.csv`;
      
      await FileSystem.writeAsStringAsync(fileUri, csvContent, {
        encoding: FileSystem.EncodingType.UTF8
      });
      
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'text/csv',
          dialogTitle: 'Export CSV Report'
        });
        return { success: true, uri: fileUri };
      } else {
        Alert.alert('Success', `CSV saved to ${fileUri}`);
        return { success: true, uri: fileUri };
      }
    } catch (error) {
      console.error('Error exporting CSV:', error);
      Alert.alert('Error', 'Failed to export CSV file');
      return { success: false, error };
    }
  },

  /**
   * Generate comprehensive PDF report
   */
  async generatePDFReport(data, options = {}) {
    try {
      const {
        title = 'Report',
        summary = {},
        logs = [],
        charts = [],
        additionalSections = []
      } = data;
      
      const html = `
        <html>
          <head>
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>${title}</title>
            <style>
              * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
              }
              body { 
                font-family: 'Arial', 'Helvetica', sans-serif; 
                margin: 20px;
                color: #333;
                line-height: 1.6;
              }
              .header { 
                text-align: center; 
                margin-bottom: 40px;
                padding-bottom: 20px;
                border-bottom: 3px solid #FFD700;
              }
              .company-name { 
                font-size: 28px; 
                font-weight: bold; 
                color: #FFD700;
                text-shadow: 1px 1px 2px rgba(0,0,0,0.1);
                margin-bottom: 10px;
              }
              .report-title { 
                font-size: 20px; 
                color: #1e3a8a;
                font-weight: 600;
                margin-bottom: 5px;
              }
              .report-meta {
                font-size: 12px;
                color: #666;
                margin-top: 10px;
              }
              .summary { 
                background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
                padding: 20px; 
                border-radius: 10px; 
                margin: 20px 0;
                box-shadow: 0 2px 4px rgba(0,0,0,0.1);
              }
              .summary-title {
                font-size: 18px;
                font-weight: bold;
                color: #1e3a8a;
                margin-bottom: 15px;
                border-bottom: 2px solid #FFD700;
                padding-bottom: 5px;
              }
              .summary-grid {
                display: grid;
                grid-template-columns: repeat(2, 1fr);
                gap: 15px;
                margin-top: 15px;
              }
              .summary-item { 
                background: white;
                padding: 12px;
                border-radius: 8px;
                border-left: 4px solid #FFD700;
              }
              .summary-label {
                font-size: 12px;
                color: #666;
                text-transform: uppercase;
                letter-spacing: 0.5px;
                margin-bottom: 5px;
              }
              .summary-value {
                font-size: 20px;
                font-weight: bold;
                color: #1e3a8a;
              }
              .table-container {
                margin: 30px 0;
                overflow-x: auto;
              }
              .table-title {
                font-size: 18px;
                font-weight: bold;
                color: #1e3a8a;
                margin-bottom: 15px;
              }
              .table { 
                width: 100%; 
                border-collapse: collapse;
                background: white;
                box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                border-radius: 8px;
                overflow: hidden;
              }
              .table th { 
                background: linear-gradient(135deg, #FFD700 0%, #FFA500 100%);
                color: #1e3a8a;
                padding: 12px;
                text-align: left;
                font-weight: bold;
                font-size: 13px;
                text-transform: uppercase;
                letter-spacing: 0.5px;
              }
              .table td { 
                border-bottom: 1px solid #e9ecef;
                padding: 12px;
                font-size: 13px;
              }
              .table tr:last-child td {
                border-bottom: none;
              }
              .table tr:hover {
                background-color: #f8f9fa;
              }
              .status-approved {
                color: #28a745;
                font-weight: 600;
              }
              .status-pending {
                color: #ffc107;
                font-weight: 600;
              }
              .section {
                margin: 30px 0;
                page-break-inside: avoid;
              }
              .section-title {
                font-size: 18px;
                font-weight: bold;
                color: #1e3a8a;
                margin-bottom: 15px;
                border-bottom: 2px solid #FFD700;
                padding-bottom: 5px;
              }
              .footer { 
                margin-top: 50px;
                padding-top: 20px;
                text-align: center; 
                color: #666;
                font-size: 12px;
                border-top: 2px solid #e9ecef;
              }
              .footer-logo {
                color: #FFD700;
                font-weight: bold;
                font-size: 14px;
                margin-bottom: 5px;
              }
              .page-break {
                page-break-after: always;
              }
              @media print {
                body {
                  margin: 0;
                  padding: 15px;
                }
                .summary, .table {
                  box-shadow: none;
                }
              }
            </style>
          </head>
          <body>
            <div class="header">
              <div class="company-name">🏏 Brother Gold Cricket BAT Factory</div>
              <div class="report-title">${title}</div>
              <div class="report-meta">
                Generated: ${moment().format('MMMM DD, YYYY [at] HH:mm:ss')}
              </div>
            </div>
            
            ${this.generateSummarySection(summary)}
            ${this.generateLogsTable(logs)}
            ${this.generateAdditionalSections(additionalSections)}
            
            <div class="footer">
              <div class="footer-logo">Brother Gold Cricket BAT Factory</div>
              <p>Proudly serving the Pakistani Cricket Industry</p>
              <p>This report was generated automatically by the Brother Gold Management System</p>
              <p style="margin-top: 10px;">© ${new Date().getFullYear()} Brother Gold. All rights reserved.</p>
            </div>
          </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ 
        html,
        base64: false
      });
      
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Share Report'
        });
      } else {
        Alert.alert('Success', 'PDF generated successfully');
      }
      
      return { success: true, uri };
    } catch (error) {
      console.error('Error generating PDF:', error);
      Alert.alert('Error', 'Failed to generate PDF');
      return { success: false, error };
    }
  },

  /**
   * Generate summary section HTML
   */
  generateSummarySection(summary) {
    if (!summary || Object.keys(summary).length === 0) return '';
    
    const items = [];
    
    if (summary.totalLogs !== undefined) {
      items.push({ label: 'Total Logs', value: summary.totalLogs.toLocaleString() });
    }
    if (summary.totalRevenue !== undefined) {
      items.push({ label: 'Total Revenue', value: `₨${summary.totalRevenue.toLocaleString()}` });
    }
    if (summary.approvedRevenue !== undefined) {
      items.push({ label: 'Approved Revenue', value: `₨${summary.approvedRevenue.toLocaleString()}` });
    }
    if (summary.pendingRevenue !== undefined) {
      items.push({ label: 'Pending Revenue', value: `₨${summary.pendingRevenue.toLocaleString()}` });
    }
    if (summary.pendingApprovals !== undefined) {
      items.push({ label: 'Pending Approvals', value: summary.pendingApprovals.toLocaleString() });
    }
    if (summary.approvedLogs !== undefined) {
      items.push({ label: 'Approved Logs', value: summary.approvedLogs.toLocaleString() });
    }
    if (summary.averagePerLog !== undefined) {
      items.push({ label: 'Average Per Log', value: `₨${summary.averagePerLog.toFixed(0).toLocaleString()}` });
    }
    if (summary.totalWorkers !== undefined) {
      items.push({ label: 'Total Workers', value: summary.totalWorkers.toLocaleString() });
    }
    if (summary.activeWorkers !== undefined) {
      items.push({ label: 'Active Workers', value: summary.activeWorkers.toLocaleString() });
    }
    if (summary.totalFactories !== undefined) {
      items.push({ label: 'Factories', value: summary.totalFactories.toLocaleString() });
    }
    
    const itemsHtml = items.map(item => `
      <div class="summary-item">
        <div class="summary-label">${item.label}</div>
        <div class="summary-value">${item.value}</div>
      </div>
    `).join('');
    
    return `
      <div class="summary">
        <div class="summary-title">Executive Summary</div>
        <div class="summary-grid">
          ${itemsHtml}
        </div>
      </div>
    `;
  },

  /**
   * Generate logs table HTML
   */
  generateLogsTable(logs) {
    if (!logs || logs.length === 0) return '';
    
    const rows = logs.map(log => `
      <tr>
        <td>${log.date}</td>
        <td>${log.worker_name || 'N/A'}</td>
        <td>${log.factory_name || 'N/A'}</td>
        <td>${log.nature_of_work || 'N/A'}</td>
        <td>₨${(log.amount_PKR || 0).toLocaleString()}</td>
        <td class="${log.approved ? 'status-approved' : 'status-pending'}">
          ${log.approved ? '✓ Approved' : '⏳ Pending'}
        </td>
      </tr>
    `).join('');
    
    return `
      <div class="table-container">
        <div class="table-title">Detailed Transaction Log</div>
        <table class="table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Worker</th>
              <th>Factory</th>
              <th>Work Description</th>
              <th>Amount</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </div>
    `;
  },

  /**
   * Generate additional sections
   */
  generateAdditionalSections(sections) {
    if (!sections || sections.length === 0) return '';
    
    return sections.map(section => {
      if (section.type === 'table') {
        return `
          <div class="section">
            <div class="section-title">${section.title}</div>
            <table class="table">
              <thead>
                <tr>
                  ${section.headers.map(h => `<th>${h}</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                ${section.rows.map(row => `
                  <tr>
                    ${row.map(cell => `<td>${cell}</td>`).join('')}
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `;
      } else if (section.type === 'text') {
        return `
          <div class="section">
            <div class="section-title">${section.title}</div>
            <p>${section.content}</p>
          </div>
        `;
      }
      return '';
    }).join('');
  }
};
