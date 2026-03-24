const xlsx = require('xlsx');

const workbook = xlsx.readFile('/Users/admin/Desktop/Project Management Tool_KD/EmpoyeeDetails.xlsx');
const sheetNames = workbook.SheetNames;

console.log('SHEETS FOUND:', sheetNames.join(', '));

sheetNames.forEach(name => {
    console.log(`\n--- SHEET: ${name} ---`);
    const sheet = workbook.Sheets[name];
    const data = xlsx.utils.sheet_to_json(sheet, { header: 1 });
    
    if (data.length === 0) {
        console.log('EMPTY');
        return;
    }

    // Display first 5 rows
    data.slice(0, 6).forEach((row, i) => {
        console.log(`Row ${i + 1}:`, row.join(' | '));
    });
    
    console.log(`Total Rows: ${data.length}`);
});
