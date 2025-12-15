# Dashboards & Reporting Features

This document describes the comprehensive dashboards and reporting features implemented in the Brother Gold Cricket BAT Factory App.

## Overview

The application now includes enhanced role-specific dashboards with real-time KPIs, advanced reporting capabilities, and multiple export options (PDF & CSV).

## Architecture

### Services Layer

#### ReportsService (`src/services/reports.js`)
Centralized service for all reporting and analytics functionality:

**Key Features:**
- Pre-aggregated KPIs for performance
- Role-based analytics (Owner, Manager)
- Date range filtering (daily, weekly, monthly, quarterly, yearly)
- Report snapshot caching with 1-hour TTL
- Comprehensive metric calculations

**Main Methods:**
- `getSummary(startDate, endDate, factoryId)` - Get summary statistics
- `getOwnerAnalytics(range)` - Owner-specific analytics
- `getManagerAnalytics(factoryId, range)` - Manager-specific analytics
- `getLogsInRange(startDate, endDate, factoryId)` - Filtered log retrieval
- `exportToCSV(logs, type)` - CSV generation
- `createReportSnapshot(userId, role, range, data)` - Cache reports
- `getReportSnapshot(userId, range)` - Retrieve cached reports

**Metrics Computed:**
- Total revenue (approved & pending)
- Log counts and approval rates
- Active worker count
- Average revenue per log
- Factory performance comparison
- Worker productivity
- Revenue trends over time
- Work type distribution
- Top performing workers
- Approval metrics

#### ExportUtils (`src/utils/exportUtils.js`)
Utility service for exporting reports:

**Features:**
- CSV file generation and sharing
- Enhanced PDF report generation with professional styling
- Multiple export formats
- Automatic file naming with timestamps
- Native sharing integration

**Main Methods:**
- `exportCSV(csvContent, filename)` - Export data as CSV
- `generatePDFReport(data, options)` - Generate comprehensive PDF
- `generateSummarySection(summary)` - Format summary HTML
- `generateLogsTable(logs)` - Format logs table HTML
- `generateAdditionalSections(sections)` - Format custom sections

### Enhanced Screens

#### Owner Dashboard (`src/screens/OwnerDashboard.js`)

**New Features:**
- Real-time KPI cards showing:
  - Total Revenue
  - Approved Revenue
  - Pending Revenue
  - Total Logs
  - Active Workers
  - Pending Approvals
  - Total Factories
  - Average Per Log

- Date range selector (Daily, Weekly, Monthly, Yearly)
- Auto-refresh with pull-to-refresh
- Caching for improved performance
- Loading states with shimmer effects

**KPI Card Design:**
- Color-coded borders for visual distinction
- Large, readable numbers
- Compact layout (2-column grid)
- Responsive design

#### Manager Dashboard (`src/screens/ManagerDashboard.js`)

**New Features:**
- Factory-specific KPIs:
  - Total Revenue (for assigned factory)
  - Approved Revenue
  - Pending Revenue
  - Total Logs
  - Active Workers
  - Pending Approvals

- Date range filtering
- Real-time analytics updates
- Worker productivity insights
- Performance metrics

#### Reports Screen (`src/screens/ReportsScreen.js`)

**Enhanced Features:**
- **Multiple Export Options:**
  - PDF export with professional formatting
  - CSV export (Detailed & Summary formats)
  
- **Detailed CSV Export:**
  - Date, Worker, Factory, Work Description, Amount, Status
  
- **Summary CSV Export:**
  - Worker-level aggregation
  - Total revenue per worker
  - Log counts
  - Approved revenue
  - Average per log

- **Enhanced PDF Reports:**
  - Executive summary section
  - Detailed transaction log
  - Professional styling
  - Company branding
  - Automatic timestamps

## Data Flow

```
User Action (Dashboard/Reports)
    ↓
ReportsService (Aggregation & Computation)
    ↓
Firestore Queries (with offline persistence)
    ↓
Data Processing & Caching
    ↓
UI Update (KPIs, Charts, Tables)
    ↓
Export (Optional) → ExportUtils → Share
```

## Caching Strategy

### Report Snapshots
Reports are cached in Firestore collection `report_snapshots` with:
- User ID
- Role (owner/manager)
- Date range
- Computed data
- 1-hour expiration

**Benefits:**
- Faster dashboard load times
- Reduced Firestore reads
- Better user experience
- Cost optimization

## Metrics & KPIs

### Revenue Metrics
- **Total Revenue**: Sum of all log amounts (approved + pending)
- **Approved Revenue**: Sum of approved log amounts
- **Pending Revenue**: Sum of pending log amounts
- **Average Per Log**: Total revenue / number of logs

### Activity Metrics
- **Total Logs**: Count of all work logs
- **Approved Logs**: Count of approved logs
- **Pending Approvals**: Count of logs awaiting approval
- **Active Workers**: Unique workers with logs in period

### Performance Metrics
- **Factory Performance**: Revenue and log counts per factory
- **Worker Productivity**: Logs and revenue per worker
- **Approval Rate**: (Approved logs / Total logs) * 100
- **Work Type Distribution**: Most common types of work

### Trend Metrics
- **Revenue Trends**: Daily revenue over selected period
- **Approval Trends**: Approval rate over time

## Export Formats

### PDF Export
**Structure:**
1. Header
   - Company name and logo
   - Report title
   - Generation timestamp
   
2. Executive Summary
   - Key metrics in grid layout
   - Color-coded values
   
3. Detailed Logs Table
   - Date, Worker, Factory, Work, Amount, Status
   - Professional styling
   - Status indicators (✓ Approved, ⏳ Pending)
   
4. Footer
   - Copyright
   - Disclaimer

**Features:**
- Professional styling
- Print-optimized layout
- Mobile-friendly
- Automatic page breaks
- Responsive tables

### CSV Export

**Detailed Format:**
```csv
Date,Worker,Factory,Work Description,Amount (PKR),Status
2024-01-15,"John Doe","Factory A","Handle shaping",1500,Approved
```

**Summary Format:**
```csv
Worker,Total Revenue (PKR),Total Logs,Approved Revenue (PKR),Average Per Log (PKR)
"John Doe",25000,20,22000,1250.00
```

## Date Range Options

All dashboards and reports support:
- **Daily**: Current day only
- **Weekly**: Current week (Monday to Sunday)
- **Monthly**: Current month
- **Quarterly**: Current quarter (3 months)
- **Yearly**: Current year
- **Custom**: User-defined start and end dates

## Performance Optimizations

1. **Firestore Indexing**: Queries optimized for date + factory filters
2. **Offline Persistence**: Enabled for offline access
3. **Report Caching**: 1-hour TTL for computed reports
4. **Lazy Loading**: Charts and heavy components loaded on demand
5. **Efficient Queries**: Minimal reads with compound queries
6. **Memoization**: Expensive calculations cached

## User Experience

### Loading States
- Shimmer/skeleton screens during data fetch
- Activity indicators for operations
- Progress feedback for exports

### Error Handling
- User-friendly error messages
- Fallback states for missing data
- Graceful degradation
- Retry mechanisms

### Accessibility
- High contrast colors
- Large touch targets
- Clear labels
- Status indicators
- Responsive design

## Security Considerations

### Data Access
- Role-based filtering (managers see only their factory)
- Owner sees all factories
- Firebase security rules enforce access control

### Report Snapshots
- User-specific snapshots
- Automatic expiration
- Read/write permissions enforced

## Future Enhancements

Potential improvements:
1. Real-time dashboard updates via Firestore listeners
2. Push notifications for pending approvals
3. Custom report builders
4. Email report delivery
5. Advanced analytics (trends, predictions)
6. Comparative analysis across date ranges
7. Worker performance rankings
8. Factory efficiency benchmarking
9. Cost analysis reports
10. Inventory tracking integration

## Testing

### Manual Testing Checklist
- [ ] Owner dashboard loads all KPIs
- [ ] Manager dashboard shows factory-specific data
- [ ] Date range filters work correctly
- [ ] PDF export generates and shares
- [ ] CSV detailed export works
- [ ] CSV summary export works
- [ ] Report caching improves performance
- [ ] Offline mode works with cached data
- [ ] Pull-to-refresh updates data
- [ ] Loading states appear correctly
- [ ] Error states handled gracefully
- [ ] All charts render properly

### Performance Metrics
- Dashboard load time: < 2 seconds
- Report generation: < 3 seconds
- Export time: < 5 seconds
- Cache hit rate: > 60%

## Troubleshooting

### Common Issues

**Dashboard not loading:**
- Check internet connection
- Verify Firestore rules
- Check for expired tokens
- Clear app cache

**Export failing:**
- Check storage permissions
- Verify file system access
- Check sharing capability
- Try smaller date range

**Metrics not updating:**
- Pull to refresh
- Clear cached snapshots
- Check date range selection
- Verify factory assignment

## API Reference

### ReportsService.getSummary()
```javascript
const summary = await ReportsService.getSummary(
  '2024-01-01',  // startDate
  '2024-01-31',  // endDate
  'factory123'   // factoryId (optional)
);

// Returns:
{
  totalLogs: 150,
  totalRevenue: 225000,
  approvedRevenue: 200000,
  pendingRevenue: 25000,
  pendingApprovals: 15,
  approvedLogs: 135,
  averagePerLog: 1500,
  totalWorkers: 25,
  totalFactories: 3,
  activeWorkers: 20,
  startDate: '2024-01-01',
  endDate: '2024-01-31'
}
```

### ReportsService.getOwnerAnalytics()
```javascript
const analytics = await ReportsService.getOwnerAnalytics('monthly');

// Returns:
{
  summary: { /* summary object */ },
  factoryPerformance: [ /* array of factory stats */ ],
  revenueTrends: [ /* daily revenue data */ ],
  topWorkers: [ /* top 5 workers */ ],
  approvalMetrics: { /* approval statistics */ },
  pendingManagersCount: 2,
  range: 'monthly'
}
```

### ExportUtils.exportCSV()
```javascript
const csvContent = ReportsService.exportToCSV(logs, 'detailed');
await ExportUtils.exportCSV(csvContent, 'report_jan_2024');
```

### ExportUtils.generatePDFReport()
```javascript
const reportData = {
  title: 'Monthly Report - January 2024',
  summary: { /* KPIs */ },
  logs: [ /* log entries */ ]
};

await ExportUtils.generatePDFReport(reportData);
```

## Conclusion

The enhanced dashboards and reporting features provide:
- Real-time visibility into business operations
- Role-specific insights and KPIs
- Professional export capabilities
- Optimized performance with caching
- Excellent user experience

These features enable better decision-making and streamline operations for the Brother Gold Cricket BAT Factory.
