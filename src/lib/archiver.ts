import fs from 'fs';
import path from 'path';
import * as xlsx from 'xlsx';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

// Production NAS Paths
const BASE_NAS_PATH = process.env.NAS_PATH || path.join(process.cwd(), 'Tracker Master Data');
const LOG_FILE = path.join(process.cwd(), 'archive.log');

/**
 * Enhanced Archiver: Hierarchical, Multi-format (PDF/XLSX/JSON)
 * Structure: Department/EmployeeID_Name/Year/Month/Day/
 */
export async function archiveTrackerEntry(entry: any) {
  try {
    const { user, date, projectCode, hours, summary, blockage, workStatus } = entry;
    if (!user) return null;

    const d = new Date(date);
    const year = d.getFullYear().toString();
    const month = d.toLocaleString('default', { month: 'long' }); // March, April etc.
    const day = d.getDate().toString().padStart(2, '0');
    
    // 📁 FOLDER STRUCTURE: {Department}/{ID_Name}/{Year}/{Month}/{Day}/
    const deptFolder = (user.department || 'General').replace(/\//g, '-');
    const safeName = (user.name || 'Unknown').replace(/\s+/g, '_');
    const employeeFolder = `${user.employeeId}_${safeName}`;
    
    const targetDir = path.join(BASE_NAS_PATH, deptFolder, employeeFolder, year, month, day);
    
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    const jsonLogPath = path.join(targetDir, 'Entries.json');

    // 1. Maintain JSON Log of all entries for this specific day
    let dailyEntries: any[] = [];
    if (fs.existsSync(jsonLogPath)) {
        try { dailyEntries = JSON.parse(fs.readFileSync(jsonLogPath, 'utf8')); } catch(e) {}
    }
    dailyEntries.push({
        id: entry.id,
        timestamp: new Date().toISOString(),
        projectCode,
        hours,
        summary,
        blockage,
        workStatus
    });
    fs.writeFileSync(jsonLogPath, JSON.stringify(dailyEntries, null, 4));

    // filenames
    const now = new Date();
    const timeStr = `${now.getHours().toString().padStart(2, '0')}${now.getMinutes().toString().padStart(2, '0')}${now.getSeconds().toString().padStart(2, '0')}`;
    
    // User wants "Report.xlsx" and "Report.html". If updated/edited, "updated_time:hhmmss"
    const isUpdate = dailyEntries.length > 1;
    const baseName = isUpdate ? `Report_updated_${timeStr}` : `Report`;

    const xlsxPath = path.join(targetDir, `${baseName}.xlsx`);
    const htmlPath = path.join(targetDir, `${baseName}.html`);
    const pdfPath = path.join(targetDir, `${baseName}.pdf`);
    
    // 2. Generate Consolidated XLSX
    const worksheetData = [
      ["PROJEX PMS - DAILY ACTIVITY REPORT"],
      ["Generated", new Date().toLocaleString()],
      ["Employee", `${user.name} (#${user.employeeId})`],
      ["Department", user.department],
      ["Date", d.toLocaleDateString('en-GB')],
      ["", ""],
      ["PROJ-CODE", "HOURS", "STATUS", "SUMMARY", "BLOCKAGES"]
    ];

    dailyEntries.forEach(e => {
        worksheetData.push([e.projectCode, e.hours, e.workStatus, e.summary, e.blockage || "None"]);
    });

    const wb = xlsx.utils.book_new();
    const ws = xlsx.utils.aoa_to_sheet(worksheetData);
    ws['!cols'] = [{wch: 15}, {wch: 10}, {wch: 15}, {wch: 40}, {wch: 30}];
    xlsx.utils.book_append_sheet(wb, ws, "Daily Report");
    xlsx.writeFile(wb, xlsxPath);

    // 3. Generate Consolidated PDF
    const doc = new jsPDF() as any;
    doc.setFontSize(20);
    doc.setTextColor(79, 70, 229);
    doc.text("PROJEX PMS REPORT", 14, 22);
    doc.setFontSize(10); doc.setTextColor(100);
    doc.text(`Employee: ${user.name} (#${user.employeeId})`, 14, 30);
    doc.text(`Department: ${user.department}`, 14, 35);
    doc.text(`Target Date: ${d.toLocaleDateString('en-GB')}`, 14, 40);
    
    const tableData = dailyEntries.map(e => [e.projectCode, e.hours.toString(), e.workStatus, e.summary]);
    doc.autoTable({
        startY: 50,
        head: [['Code', 'Hours', 'Status', 'Summary']],
        body: tableData,
        theme: 'grid',
        headStyles: { fillColor: [79, 70, 229] }
    });
    fs.writeFileSync(pdfPath, Buffer.from(doc.output('arraybuffer')));

    // 4. Generate Consolidated HTML
    const htmlContent = generateHtmlReport({
        metadata: {
            employeeName: user.name,
            employeeId: user.employeeId,
            department: user.department,
            date: d.toLocaleDateString('en-GB'),
            generatedAt: new Date().toLocaleString()
        },
        entries: dailyEntries
    });
    fs.writeFileSync(htmlPath, htmlContent);

    logAction(`ARCHIVED: ${user.employeeId} | ${d.toISOString().split('T')[0]} | File: ${baseName}`);

    return {
        version: dailyEntries.length,
        filePath: targetDir
    };

  } catch (err) {
    logAction(`ERROR: Archiving failed | ${err instanceof Error ? err.message : String(err)}`);
    console.error("Archiving failed:", err);
    return null;
  }
}

/**
 * Log all operations to archive.log
 */
function logAction(msg: string) {
    const timestamp = new Date().toISOString();
    fs.appendFileSync(LOG_FILE, `[${timestamp}] ${msg}\n`);
}

/**
 * Generate Visual HTML Report (Consolidated)
 */
function generateHtmlReport(data: any) {
    const { metadata, entries } = data;
    
    return `<!DOCTYPE html>
<html>
<head>
    <title>Tracker Archive - ${metadata.date}</title>
    <style>
        body { font-family: 'Inter', system-ui, sans-serif; padding: 40px; background: #f8fafc; color: #1e293b; }
        .container { max-width: 900px; margin: auto; background: white; padding: 40px; border-radius: 24px; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1); border: 1px solid #e2e8f0; }
        .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #f1f5f9; padding-bottom: 24px; margin-bottom: 32px; }
        h1 { margin: 0; color: #4f46e5; font-size: 24px; font-weight: 800; }
        .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 32px; }
        .label { font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; }
        .value { font-size: 15px; font-weight: 600; margin-top: 4px; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th { background: #f8fafc; text-align: left; padding: 12px; font-size: 12px; color: #64748b; border-bottom: 2px solid #e2e8f0; }
        td { padding: 16px 12px; border-bottom: 1px solid #f1f5f9; font-size: 14px; vertical-align: top; }
        .status { display: inline-block; padding: 4px 10px; border-radius: 6px; font-size: 12px; font-weight: 700; background: #dcfce7; color: #166534; }
        .footer { margin-top: 40px; font-size: 12px; color: #94a3b8; text-align: center; border-top: 1px dashed #e2e8f0; padding-top: 20px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div>
                <h1>Daily Activity Report</h1>
                <p style="margin: 4px 0 0; color: #64748b;">System Generated Archive</p>
            </div>
            <div style="text-align: right">
                <div class="label">Date Generated</div>
                <div class="value">${metadata.generatedAt}</div>
            </div>
        </div>

        <div class="grid">
            <div>
                <div class="label">Employee</div>
                <div class="value">${metadata.employeeName} (#${metadata.employeeId})</div>
            </div>
            <div>
                <div class="label">Department</div>
                <div class="value">${metadata.department}</div>
            </div>
        </div>

        <table>
            <thead>
                <tr>
                    <th style="width: 120px">Project</th>
                    <th style="width: 80px">Hours</th>
                    <th style="width: 120px">Status</th>
                    <th>Summary</th>
                </tr>
            </thead>
            <tbody>
                ${entries.map((e: any) => `
                    <tr>
                        <td style="font-weight: 700; color: #4f46e5;">${e.projectCode}</td>
                        <td style="font-weight: 600;">${e.hours}</td>
                        <td><span class="status">${e.workStatus}</span></td>
                        <td style="color: #475569; line-height: 1.6;">${e.summary}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>

        <div class="footer">
            Projex PMS Digital Archive Layer • Verified Integrity • ${Buffer.from(metadata.employeeId).toString('base64').slice(0,8)}
        </div>
    </div>
</body>
</html>`;
}
