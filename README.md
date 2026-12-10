# StarLive Credit Management

ระบบบริหารเครดิตการค้า (Trade Credit Management) สำหรับ บริษัท สตาร์ไลฟ์ ออนไลน์ จำกัด

## Product scope
- Hybrid intake: ลูกค้าสมัครออนไลน์ และพนักงานขายสร้างคำขอแทนลูกค้า
- บุคคลธรรมดาและนิติบุคคล
- ทะเบียนคำขอเครดิต, เอกสารประกอบ, ตรวจสอบภาคสนาม, Credit Scoring, Tier A-D
- Approval workflow ตามวงเงินและผู้มีอำนาจ
- Credit limit, order checks, billing, collection และ credit review
- Document watermark, รับรองสำเนาถูกต้อง และ e-signature capture

## Source policy basis
Implementation starts from the company's supplied documents:
- `คู่มือระบบเครดิตและแบบฟอร์มมาตรฐาน_การขายออฟไลน์.docx` (SOP-FIN-CR-001)
- `Workflow_สตาร์ไลฟ์ออนไลน์.docx`

The source documents describe offline B2B/trade-credit operations. The hybrid online channel is an extension requested by the company; it must retain the same control and approval workflow.

## Important policy items requiring company confirmation
The source documents contain different overdue thresholds (3–5 days in the policy and 1–5 days in the workflow) and different probation purchase ranges. These will be configurable, not silently hard-coded. Late-payment charges, guarantee wording, and enforceability require legal review before production use.

## Planned architecture
- Frontend: React + TypeScript + Vite
- API: Cloudflare Worker
- Database: Cloudflare D1
- Private document storage: Cloudflare R2
- Hosting/domain: temporary Cloudflare development URL; `www.starlive-s.com` is planned for a later DNS connection
- Source control: GitHub

## Development status
Initial project scaffold. Not production-ready. Authentication, authorization, file security, audit logging, policy configuration, tests, and deployment gates must be completed before handling real customer data.

## Local development
```bash
npm install
npm run dev
```
