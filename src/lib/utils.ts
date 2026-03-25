
export function getInitials(name: string | null) {
  if (!name) return "?";
  if (name.toUpperCase() === "ADMIN") return "ADMIN";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.substring(0, 1).toUpperCase();
}

export function cn(...classes: (string | undefined | false | null)[]) {
  return classes.filter(Boolean).join(" ");
}

export function downloadAsHtml(filename: string, title: string, headers: string[], rows: any[][]) {
  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; background: #f8fafc; color: #1e293b; }
        .container { max-width: 1200px; margin: 0 auto; background: #fff; padding: 40px; border-radius: 24px; box-shadow: 0 10px 25px rgba(0,0,0,0.05); }
        .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 32px; border-bottom: 2px solid #f1f5f9; padding-bottom: 20px; }
        h1 { margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.5px; }
        .timestamp { font-size: 13px; color: #64748b; font-weight: 600; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th { background: #1e293b; color: #fff; text-align: left; padding: 16px; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
        td { padding: 16px; border-bottom: 1px solid #f1f5f9; fontSize: 14px; color: #334155; line-height: 1.5; }
        tr:nth-child(even) { background: #f9fafb; }
        tr:hover { background: #f1f5f9; }
        .footer { margin-top: 40px; text-align: center; color: #94a3b8; font-size: 12px; font-weight: 600; }
        .badge { display: inline-block; padding: 4px 10px; border-radius: 8px; font-weight: 800; font-size: 11px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div>
                <h1>${title}</h1>
                <div class="timestamp">Generated on ${new Date().toLocaleString('en-GB')}</div>
            </div>
            <div style="font-weight: 900; color: #0f172a; font-size: 20px;">PROJEX</div>
        </div>
        <table>
            <thead>
                <tr>
                    ${headers.map(h => `<th>${h}</th>`).join('')}
                </tr>
            </thead>
            <tbody>
                ${rows.map(row => `
                    <tr>
                        ${row.map(cell => `<td>${cell !== null && cell !== undefined ? cell : '-'}</td>`).join('')}
                    </tr>
                `).join('')}
            </tbody>
        </table>
        <div class="footer">
            © ${new Date().getFullYear()} PROJEX Automation Platform • Internal Data Report
        </div>
    </div>
</body>
</html>
  `;

  const blob = new Blob([htmlContent], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.html') ? filename : `${filename}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
