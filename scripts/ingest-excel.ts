import { PrismaClient } from '@prisma/client';
import * as xlsx from 'xlsx';
import path from 'path';

const prisma = new PrismaClient();
const EXCEL_PATH = '/Users/admin/Desktop/Project Management Tool_KD/EmpoyeeDetails.xlsx';
const ADMIN_ID = 'cmmls308p0000f9aap3o7lt8r'; // Admin ID found earlier

async function main() {
    const workbook = xlsx.readFile(EXCEL_PATH);

    // 1. Ingest Employees -> EmployeeRecord
    console.log('Ingesting Employees...');
    const employeeSheet = workbook.Sheets['Employees'];
    const employeeData = xlsx.utils.sheet_to_json(employeeSheet) as any[];

    for (const emp of employeeData) {
        const name = emp['Employee Name'];
        const id = emp['Employee ID'];
        const dept = emp['Department Name'];

        if (!id || !name) continue;

        try {
            await prisma.employeeRecord.upsert({
                where: { employeeId: String(id) },
                update: { name: String(name), department: String(dept || 'Unassigned') },
                create: { 
                    employeeId: String(id), 
                    name: String(name), 
                    department: String(dept || 'Unassigned') 
                }
            });
        } catch (e: any) {
            console.error(`Failed to ingest employee ${id}:`, e.message);
        }
    }

    // 2. Ingest Master Department -> DepartmentSetting & HOD mapping
    console.log('Ingesting Departments...');
    const deptSheet = workbook.Sheets['Master Department'];
    const deptData = xlsx.utils.sheet_to_json(deptSheet) as any[];

    for (const dept of deptData) {
        const name = dept['Department Name'];
        const hod = dept['Head Of Department'];

        if (!name) continue;

        try {
            await (prisma.departmentSetting as any).upsert({
                where: { department: String(name) },
                update: {},
                create: { department: String(name) }
            });
            
            // If HOD exists, we might want to flag the EmployeeRecord or just log it
            if (hod) {
                // Find employee by name (approximate) or ID if we had it.
                // For now just logging.
                console.log(`Department: ${name} -> HOD: ${hod}`);
            }
        } catch (e: any) {
            console.error(`Failed to ingest department ${name}:`, e.message);
        }
    }

    // 3. Ingest Master Project -> Project
    console.log('Ingesting Projects...');
    const projectSheet = workbook.Sheets['Master Project'];
    const projectData = xlsx.utils.sheet_to_json(projectSheet) as any[];

    for (const proj of projectData) {
        const code = proj['Project Code'];
        const name = proj['Project Name'] || proj['Project Code'];
        const client = proj['Client Name'];

        if (!code) continue;

        try {
            await prisma.project.create({
                data: {
                    name: String(name),
                    description: client ? `Client: ${client}` : `Project Code: ${code}`,
                    ownerId: ADMIN_ID,
                    department: 'ADMIN' // Default for imported projects
                }
            });
        } catch (e: any) {
             // Likely duplicate or missing owner
        }
    }

    console.log('Ingestion complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
