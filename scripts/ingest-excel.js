const { PrismaClient } = require('@prisma/client');
const xlsx = require('xlsx');

const prisma = new PrismaClient();
const EXCEL_PATH = '/Users/admin/Desktop/Project Management Tool_KD/EmpoyeeDetails.xlsx';
const ADMIN_ID = 'cmmls308p0000f9aap3o7lt8r';

async function main() {
    const workbook = xlsx.readFile(EXCEL_PATH);

    // 1. Ingest Employees
    console.log('Ingesting Employees...');
    const employeeSheet = workbook.Sheets['Master Employee'];
    const employeeData = xlsx.utils.sheet_to_json(employeeSheet);


    for (const emp of employeeData) {
        const id = emp['Employee ID'];
        const name = emp['Employee Name'];
        let dept = (emp['Department  Name'] || emp['Department Name'] || 'Unassigned').toString().toUpperCase().trim();

        if (!id || !name) continue;
        try {
            await prisma.employeeRecord.upsert({
                where: { employeeId: String(id) },
                update: { name: String(name), department: dept },
                create: { employeeId: String(id), name: String(name), department: dept }
            });
        } catch (e) {}
    }

    // 2. Ingest Departments
    console.log('Ingesting Departments...');
    const deptSheet = workbook.Sheets['Master Department'];
    const deptData = xlsx.utils.sheet_to_json(deptSheet);
    for (const dept of deptData) {
        const rawName = dept['Department Name'];
        if (!rawName) continue;
        const name = String(rawName).toUpperCase().trim();
        const hod = dept['HOD'] || null;
        try {
            await prisma.departmentSetting.upsert({
                where: { department: name },
                update: { hodName: hod ? String(hod) : null },
                create: { department: name, hodName: hod ? String(hod) : null }
            });
        } catch (e) {}

    }

    // Manually add PROJECTS department as requested
    console.log('Ingesting PROJECTS Department...');
    try {
        await prisma.departmentSetting.upsert({
            where: { department: 'PROJECTS' },
            update: { hodName: 'Sunil Sampat Patil' },
            create: { department: 'PROJECTS', hodName: 'Sunil Sampat Patil' }
        });
    } catch (e) {}

    // 3. Ingest Projects

    console.log('Ingesting Projects...');
    const projectSheet = workbook.Sheets['Master Project'];
    const projectData = xlsx.utils.sheet_to_json(projectSheet);
    for (const proj of projectData) {
        const code = proj['Project Code'];
        const name = proj['Project Name'] || proj['Project Code'];
        if (!code) continue;
        try {
            await prisma.project.create({
                data: { name: String(name), description: proj['Client Name'] || code, ownerId: ADMIN_ID, department: 'ADMIN' }
            });
        } catch (e) {}
    }

    console.log('Ingestion complete!');
}

main().finally(() => prisma.$disconnect());
