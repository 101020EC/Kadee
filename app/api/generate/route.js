import { NextResponse } from 'next/server';
import { logEvent } from '@/app/lib/logger';
import { closedResponse } from '@/app/lib/gate';
import { getTemplateBuffer } from '@/app/lib/templateCache';
import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import { postProcessDocx, keepPlateTogether, keepTitleTogether } from '@/app/lib/keepTogether';

const TEMPLATES = {
  thai_vehicle: { filename: 'PTK.docx', name: 'รถไทย' },
  violation: { filename: 'MY.docx', name: 'MY ผิดพิธีการ' },
  vis: { filename: 'VIS.docx', name: 'MY VIS' }
};

export async function POST(request) {
  let data;
  try {
    data = await request.json();
    
    if (!data) {
      return NextResponse.json({ error: 'No data provided' }, { status: 400 });
    }
    // grill 2026-12-10 (customshub D134): a form left open from before the window closed stops here too
    const closed = await closedResponse(request, 'generate', data.proposer_name || '');
    if (closed) return closed;
    
    // ฝั่งเว็บส่งมาแค่ชื่อระบบ เซิร์ฟเวอร์เลือกไฟล์เอง ไม่ดึง URL ที่ผู้ใช้ส่งมา
    const templateType = TEMPLATES[data.system] ? data.system : 'violation';
    const { filename, name: templateName } = TEMPLATES[templateType];

    // Load template using In-Memory Cache (RAM cache) or fallback to Firestore/Local
    const templateBuffer = await getTemplateBuffer(templateType, filename);
    
    // Load the document using PizZip and Docxtemplater
    const zip = new PizZip(templateBuffer);
    const doc = new Docxtemplater(zip, {
      paragraphLoop: true,
      linebreaks: true,
      delimiters: {
        start: '{{',
        end: '}}'
      }
    });
    
    // Render the document (replace all {{variable}} placeholders)
    // grill 2026-12-17 D1: ตัวย่อหน้าเลขแฟ้มคดีมาจากฟอร์มแล้ว (เดิมฝังในแม่แบบ) — หน้าเว็บเก่าที่ยังเปิดค้างไม่ส่งมา ใช้ ดปบ.ร.
    const casePrefix = typeof data.case_prefix === 'string' ? data.case_prefix.trim() : 'ดปบ.ร.';
    doc.render({
      ...data,
      case_prefix: casePrefix,
      vehicle_plate: keepPlateTogether(data.vehicle_plate),
      person_name: keepTitleTogether(data.person_name)
    });

    // วันที่ / มาตรา / พ.ศ. / จำนวนเงิน ฯลฯ ไม่ให้ Word ตัดข้ามบรรทัด
    postProcessDocx(doc.getZip());
    
    // Generate the output buffer
    const outBuffer = doc.getZip().generate({
      type: 'nodebuffer',
      compression: 'DEFLATE'
    });
    
    const caseNumberStr = (data.case_number || 'Output').replace(/[\/\\]/g, '_');
    const outFilename = `Memo_${caseNumberStr}.docx`;

    await logEvent('generate', 'success', {
      template: templateName,
      case_number: data.case_number ? `${casePrefix}${data.case_number}` : data.case_number,
      declaration_number: data.declaration_number,
      doc_date: data.doc_date_th || data.doc_date,
      proposer_name: data.proposer_name
    });
    
    // Return the generated DOCX file
    return new Response(outBuffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="output.docx"; filename*=UTF-8''${encodeURIComponent(outFilename)}`
      }
    });
    
  } catch (error) {
    console.error('Failed to generate document:', error);

    const templateName = TEMPLATES[data?.system]?.name || 'ไม่ทราบแน่ชัด';

    await logEvent('generate', 'error', {
      template: templateName,
      proposer_name: data ? data.proposer_name : null,
      case_number: data ? data.case_number : null,
      declaration_number: data ? data.declaration_number : null
    }, error.message);
    return NextResponse.json({ error: `Failed to generate document: ${error.message}` }, { status: 500 });
  }
}
export const dynamic = 'force-dynamic';
