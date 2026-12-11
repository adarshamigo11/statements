// Real first names — 4-6 char, drawn from observed SBI UPI narrations
const NAMES = [
  "VINOD","RAJAT","HARI","KAMAL","DIPAK","SHIVA","ANKIT","KUMAR","JITU","SUMIT",
  "RUBI","ATUL","GOPAL","MOHIT","RAHUL","ANUJ","NITIN","RAVI","ASIF","TARUN",
  "MONU","KARAN","KAJAL","DISHA","ANIL","ARUN","AJAY","SONU","RAJIV","AMIT",
  "GORAV","ROHIT","VIJAY","RAJ","KAPIL","ASHOK","VIKAS","ANAND","MANOJ","RAJES",
  "PRIYA","MEENA","SEEMA","REKHA","SUDHA","KIRAN","NEHA","POOJA","SUMAN","JYOTI",
  "MUKES","SUNIL","YOGES","DEVEN","SAVIT","HARSH","NIKHI","DINES","GAURA","VIVEK",
];
// Bank IFSC prefixes seen in actual SBI UPI narrations
const BANKS = [
  "ICIC","PUNB","INDB","IDIB","KKBK","HDFC","SBIN","UTIB","CBIN","YESB",
  "BARB","IOBA","UBIN","BKID","CNRB","FDRL","IBKL","PYTM","AIRP","AXIB",
];
// Kotak-style realistic counterparty lists
const SURNAMES = [
  "SHARMA","VERMA","SAHU","YADAV","KUMAR","PATEL","SINGH","GOUR","KHAN","LODHI",
  "MISHRA","PAWAR","JAIN","SHAH","PASWAN","CHAUHAN","PANTHI","GAVLI","TIWARI",
  "DUBEY","GUPTA","AGRAWAL","PANDEY","MEHRA","KAPOOR","RAWAT","BHATT","JOSHI",
];
const MERCHANTS = [
  "Swiggy Ltd","Google India DI","Zudio","Zomato","BharatPe","Amazon Pay",
  "Flipkart","BSES","Reliance Jio","Coffee and Tea","Nirmal Filling",
  "Gaur Super Mark","Mobikwik Merchan","Matrashis Trade","Shree Kashi Tra",
  "Avenue Supermar","Trip Jack Priva","Bhopal Kirana A","Shubham Housing",
  "Ishan Medical","Kunal Dairy And","Arihant Mobile","Pawan Mobile Sh",
];
const UPI_SUFFIXES = [
  "UPI","UPI","UPI","UPI","Pay for Intent","Payment from Ph",
  "Pay to BharatPe","Rewarded for tr","Sent using Payt","Paid via Navi U",
];
const IMPS_PURPOSES = ["TRANSFER","PAYMENT","REMITTANCE","VENDOR","CONTRACT","BILL PAYMENT"];
const NEFT_PURPOSES = ["TRANSFER","PAYMENT","REMITTANCE","SETTLEMENT","REFUND","VENDOR"];
const RTGS_PURPOSES = ["TRANSFER","REMITTANCE","SETTLEMENT","CONTRACT","HIGH VALUE","VENDOR"];
const COMPANY_NAMES = [
  "TATA STEEL LIMITED","INFOSYS LIMITED","WIPRO LIMITED","TCS LIMITED",
  "HDFC BANK LTD","RELIANCE INDUSTRIES","LARSEN AND TOUBRO","ITC LIMITED",
  "HCL TECHNOLOGIES","TECH MAHINDRA","BAJAJ FINANCE","ACCENTURE SOLUTIONS",
  "CAPGEMINI TECH","IBM INDIA","COGNIZANT TECH","MAHINDRA LOGISTICS",
];

// Canara — title-cased full names, matches narration observed in reference PDF
const CANARA_FIRST = [
  "Meera","Ritu","Radhika","Dinesh","Rahul","Imran","Sunita","Aarav","Pooja",
  "Sneha","Madhu","Bhavna","Seema","Chitra","Harish","Neha","Mahesh","Sunil",
  "Deepak","Zoya","Meena","Ashish","Nandini","Tanvi","Geeta","Preeti","Faizan",
  "Salman","Sudha","Ajay","Anil","Pradeep","Priti","Riya","Manoj","Naresh",
  "Jyoti","Amit",
];
const CANARA_LAST = [
  "Pillai","Nair","Narayan","Agarwal","Yadav","Khan","Gupta","Sharma","Patel",
  "Singh","Chavan","Jaiswal","Khan","Sen","Chaudhary","Verma","Joshi","Mehta",
  "Sahu","Siddiqui","Bansal","Tyagi","Deshmukh","Thakur","Chandra","Joshi",
  "Ansari","Sheikh","Venkatesan","Choudhary","Rao","Iyer","Dutta","Menon",
  "Tiwari","Pawar","Agarwal","Kumar",
];
const CANARA_HANDLE_PREFIX = ["YBL","AXL"];
const CANARA_DOMAINS_YBL = ["ybl","pty","ptys","okbizaxis","topay@hdfcbank"];
const CANARA_DOMAINS_AXL = ["axl","yespop","axisbank","cnrb","okbizaxis","pty","ptys"];

// Axis — counterparties + bank names exactly as rendered in reference PDF.
const AXIS_FIRST = [
  "Saniya","Saad","Sakib","Sameena","Sayra","Shahin","Uvesh","Roshnara","Rabiul",
  "Sabnam","Aasif","Aman","Rajeeb","Harsimran","Imran","Sahil","Nadeem","Faizan",
  "Arshad","Sureka","Hazel","Anaya","Mohd","Jawed","Subhash","Rachamadu","Hari Krishna",
];
const AXIS_ENTITIES = [
  "SPOTECH INFRA","FEBRO ZONE","ZOOM TEXO MART","S S TRADING CO","LA VERNE",
  "ZAPPRISTINE TRA","DELIZAA INDUSTRIES PRIVATE L","VIRAJ ENTERPRISES","SUREKA KNIT FAB",
  "SEHMI CREATIONS HARSIMRAN","DIAMOND ENGG . WORKS","SORAB WIRE COMPANY",
  "SHREE SUDERSHAN STEELS","BEST AGENCY","SUBHASH MATTING","NERUTI ENTERPRISE",
  "SPOTECHINFRA","HAZEL DELIGHTFU","PAAWAN INDUSTRIES","ANANYACO","M/S.S S TECHNOLOGY",
  "RAJEEB TRADERS","S.S. TRADING CO","ZOOM TEXO MART","UNIQUE","SPOTECH INFRA",
];
const AXIS_BANKS = [
  "ICICI BANK LIMITED","INDUSIND BANK","KOTAK MAHINDRA BANK","HDFC BANK","ICICI BANK",
  "Kotak Mahindra Bank","YES BANK","BANK OF BARODA","PUNJAB NATIONAL BANK",
  "IDFC FIRST BANK LTD","CENTRAL BANK OF INDI","UJJIVAN SMALL FINANC",
  "FINO PAYMENTS BANK L","AXIS BANK","THE ANDHRA PRADESH S","NAGPUR NAGARIK SAHAK",
];
// NEFT instrument prefixes (mobile-banking NEFT shows AXOMB; inward shows others)
const AXIS_NEFT_PREFIX = ["VARAH","CBIN","KKBKH","APLN","BARB","NGSB","IDFB","HDFC","KKBK"];
// Originating-branch ("Init.Br") codes other than the account's own branch.
const AXIS_OTHER_BR = ["248","394","1523","1100","002","1110","1153"];

// SBI2 (JasperReports/OpenPDF format) — counterparty names render as an
// uppercase first name optionally followed by a single initial (DINESH, IRFANM,
// RITUM, AMITD). Banks are 4-letter IFSC prefixes (reuse BANKS).
const SBI2_INITIALS = ["", "", "M", "D", "K", "S", "R", "G", "P", "N"];

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const digits = (n) => {
  let s = "";
  for (let i = 0; i < n; i++) s += rand(0, 9);
  return s;
};

// Refs in real SBI PDFs are 13 digits, almost always starting with 4
// (e.g. "TRANSFER FROM 4120188543779", "TRANSFER TO 4280075290172").
const refFrom = () => "4" + digits(12);
const refTo = () => "4" + digits(12);
const upiRef = () => digits(12);
// Tail in rakesh-style SBI UPI is always a 10-digit phone-like sequence
const upiTail = () => digits(10);

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
// Real SBI/Kotak PDFs render day without leading zero ("1 Oct 2025", not "01 Oct 2025")
const fmtDate = (d) => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;

const fmtAmt = (n) =>
  Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// UPI caps differ by account/bank profile.
//   - Savings (Kotak 811): ₹1L/txn, ₹1L/day, 20 txns/day
//   - Current (SBI churn-style): ₹2L/txn, no practical day-volume cap, 50+ txns/day
// Per-account limits derived inside generateStatement so callers can override.
const KOTAK_PER_TXN_CAP = 100000;
const KOTAK_DAILY_CAP = 100000;
const KOTAK_DAILY_COUNT_CAP = 20;
const CURRENT_PER_TXN_CAP = 200000;
const CURRENT_DAILY_CAP = 1000000;
const CURRENT_DAILY_COUNT_CAP = 80;
function pickTxnType() { return "upi"; }
// Heavy-churn current accounts: small UPI amounts dominate (100-15k), rare > 15k.
function amountForChurn(perTxnCap) {
  const r = Math.random();
  let amt;
  if (r < 0.40) amt = rand(100, 3000);          // small everyday
  else if (r < 0.92) amt = rand(3000, 14999);   // typical
  else amt = rand(14999, Math.min(20000, perTxnCap)); // rare larger
  return round2(amt);
}
// Axis business current account: medium-to-large NEFT/IMPS/UPI transfers.
// Reference shows a wide spread (₹2k everyday up to ₹5L wholesale settlements).
function amountForAxis(perTxnCap) {
  const r = Math.random();
  let amt;
  if (r < 0.45) amt = rand(2000, 30000);
  else if (r < 0.80) amt = rand(20000, 100000);
  else if (r < 0.95) amt = rand(50000, 200000);
  else amt = rand(100000, Math.min(500000, perTxnCap));
  if (amt > perTxnCap) amt = perTxnCap;
  return round2(amt);
}
// SBI2 current account: round NEFT/UPI transfers, mostly ₹10k–₹37k.
function amountForSbi2(perTxnCap) {
  const r = Math.random();
  let amt;
  if (r < 0.30) amt = rand(50, 150) * 100;     // 5k–15k
  else if (r < 0.85) amt = rand(150, 370) * 100; // 15k–37k
  else amt = rand(370, 600) * 100;             // 37k–60k
  if (amt > perTxnCap) amt = perTxnCap;
  return amt;
}
// Salaried/savings: bigger spread up to per-txn cap.
function amountForRetail(perTxnCap) {
  const r = Math.random();
  let amt;
  if (r < 0.55) amt = rand(50, 2000) + Math.random();
  else if (r < 0.90) amt = rand(2000, 25000) + Math.random();
  else amt = rand(25000, perTxnCap) + Math.random();
  if (amt > perTxnCap) amt = perTxnCap;
  return round2(amt);
}
const dayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
function round2(n) {
  // Occasionally round amount (simulate 50.00, 100.00)
  if (Math.random() < 0.18) return Math.round(n);
  return Math.round(n * 100) / 100;
}

export function generateStatement(cfg) {
  let startDate, endDate, months;
  if (cfg.dateMode === "custom" && cfg.startDate && cfg.endDate) {
    startDate = new Date(cfg.startDate);
    endDate = new Date(cfg.endDate);
    if (endDate < startDate) [startDate, endDate] = [endDate, startDate];
    months =
      (endDate.getFullYear() - startDate.getFullYear()) * 12 +
      (endDate.getMonth() - startDate.getMonth()) + 1;
  } else {
    const presetMonths = parseInt(cfg.period, 10);
    endDate = new Date();
    // Exactly N calendar months: 1st of the month (N-1) ago through today.
    startDate = new Date(endDate.getFullYear(), endDate.getMonth() - (presetMonths - 1), 1);
    months = presetMonths;
  }

  const isSalaried = cfg.employmentType === "salaried";
  const isSelfEmployed = cfg.employmentType === "self_employed";

  const rawSalary = isSalaried ? (parseFloat(cfg.monthlyIncome) || 0) : 0;
  const salary = rawSalary;

  // Self-employed path: SBI SSBL needs ₹40L annual turnover = ₹3,33,333/mo.
  // Floor monthly turnover so generated inflows pass the underwriter threshold.
  const SBI_SSBL_TURNOVER_MONTHLY = 333333;
  const rawTurnover = isSelfEmployed ? (parseFloat(cfg.monthlyTurnover) || 0) : 0;
  const monthlyTurnover = isSelfEmployed && rawTurnover > 0 && rawTurnover < SBI_SSBL_TURNOVER_MONTHLY
    ? SBI_SSBL_TURNOVER_MONTHLY
    : rawTurnover;
  const businessName = (cfg.businessName || pick(COMPANY_NAMES)).toUpperCase();

  const isKotak = cfg.format === "Kotak";
  const isCanara = cfg.format === "Canara";
  const isAxis = cfg.format === "AxisBank";
  const isSbi2 = cfg.format === "SBI2";
  const isBOI = cfg.format === "BOI";
  const canaraBranchCode = (cfg.branchCode && String(cfg.branchCode).trim())
    || ((cfg.accountNumber || "0000").toString().slice(0, 4));
  // Axis "Init.Br" — the account's home branch code. Prefer explicit field,
  // else last 4 of IFSC (UTIB0003886 → 3886), else 4-digit fallback.
  const axisBranchCode = (cfg.initBr && String(cfg.initBr).trim())
    || (cfg.ifsc ? String(cfg.ifsc).slice(-4).replace(/^0+/, "") || String(cfg.ifsc).slice(-4) : "")
    || "3886";
  // Axis "Business Select" + SBI2 current accounts churn like SBI current.
  const isCurrent = (cfg.accountType || "").toLowerCase() === "current" || isSelfEmployed || isAxis || isSbi2;
  // Current/self-employed accounts mirror the rakesh-style PDF: 20-30 UPI/day churn.
  // Savings: lower frequency, bigger amounts, salary-anchored.
  const baseTotal = isAxis
    ? months * 24                 // ~24 txns/month — matches reference Axis density
    : isSbi2
    ? months * 48                 // ~48 txns/month — matches reference SBI2 density
    : isCurrent
    ? Math.min(months * 700, 2000) // cap keeps preview/PDF responsive
    : (months <= 3 ? 75 : months <= 6 ? 150 : months <= 12 ? 300 : months * 25);
  const perMonth = Math.max(5, Math.floor(baseTotal / months));
  const interestRate = parseFloat(cfg.interestRate) || 2.5;
  const openingBalance = parseFloat(cfg.openingBalance) || 0;
  // Per-account UPI policy: Kotak 811 keeps strict ₹1L/day; SBI current relaxes.
  const UPI_PER_TXN_CAP = isAxis ? 500000
                          : isSbi2 ? 600000
                          : isKotak ? KOTAK_PER_TXN_CAP
                          : isCurrent ? CURRENT_PER_TXN_CAP : KOTAK_PER_TXN_CAP;
  const UPI_DAILY_CAP = isAxis ? 2500000
                        : isSbi2 ? 2500000
                        : isKotak ? KOTAK_DAILY_CAP
                        : isCurrent ? CURRENT_DAILY_CAP : KOTAK_DAILY_CAP;
  const UPI_DAILY_COUNT_CAP = isAxis ? 15
                              : isSbi2 ? 12
                              : isKotak ? KOTAK_DAILY_COUNT_CAP
                              : isCurrent ? CURRENT_DAILY_COUNT_CAP : KOTAK_DAILY_COUNT_CAP;
  const amountForType = (_t) => isAxis
    ? amountForAxis(UPI_PER_TXN_CAP)
    : isSbi2
    ? amountForSbi2(UPI_PER_TXN_CAP)
    : isCurrent
    ? amountForChurn(UPI_PER_TXN_CAP)
    : amountForRetail(UPI_PER_TXN_CAP);
  let balance = openingBalance;

  const transactions = [];
  const cursor = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
  // Stable salary employer tag throughout statement
  const employerTag = (cfg.employer || pick(COMPANY_NAMES)).toUpperCase();
  const salarySbinA = "SBIN" + digits(7);
  // NEFT UTR: <IFSC-4-letter-prefix><YYYYMMDD><8-digit-seq> = 20 chars (SBI corp salary format)
  const utrFor = (d) => {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return "SBIN" + yyyy + mm + dd + digits(8);
  };
  // SBI loan policy: salary credit must be on a CONSISTENT date across months
  // (lender flags drifting payroll as gig income). Pick one anchor day for the
  // whole statement; per-month we only nudge ±1 day for weekend/holiday shifts.
  const salaryAnchorDay = cfg.salaryType === "fixed"
    ? Math.max(1, Math.min(28, parseInt(cfg.salaryDate, 10) || 1))
    : rand(1, 5);

  // Per-statement counterparty pools — anti-churn. Real spenders deal with
  // a small recurring set, not 200 unique payers. Credit pool kept tight so
  // incoming UPI looks like family/regulars, not "account churning".
  const samplePool = (arr, n) => {
    const copy = arr.slice();
    const out = [];
    while (out.length < n && copy.length) {
      const i = Math.floor(Math.random() * copy.length);
      out.push(copy.splice(i, 1)[0]);
    }
    return out;
  };
  // Recurring autodebit profile — fixed across all months for consistency.
  // Real salaried accounts have 2-4 NACH/SI mandates that fire ~same date every month.
  const SIP_AMCS = ["AXIS MF", "HDFC MF", "SBI MF", "ICICI PRU MF", "NIPPON MF", "MIRAE ASSET"];
  const INSURERS = ["LIC OF INDIA", "HDFC LIFE", "TATA AIA LIFE", "ICICI PRU LIFE", "MAX LIFE INS"];
  const TELCOS = ["JIO PREPAID", "AIRTEL POSTPAID", "VI POSTPAID", "BSNL"];
  // SBI FOIR rule: total fixed obligations / NMI ≤ 50% (Xpress Credit allows
  // up to 65% but a fresh PL applicant should leave headroom). We size mandates
  // so EMI+SIP+insurance+bill stay ≤ 40% of salary, leaving 10% slack for the
  // new loan EMI the underwriter will add.
  const FOIR_BUDGET = 0.40;
  const recurringMandates = (() => {
    if (!isSalaried || salary <= 0) return [];
    const list = [];
    let used = 0;
    const room = () => Math.max(0, salary * FOIR_BUDGET - used);
    const add = (m) => {
      if (m.amount <= 0 || m.amount > room()) return;
      list.push(m);
      used += m.amount;
    };
    // EMI first (biggest commitment) — ~50% of salaried accounts have one
    if (Math.random() < 0.5) {
      const cap = Math.min(room(), salary * 0.20);
      const amt = Math.round((salary * (0.08 + Math.random() * 0.10)) / 100) * 100;
      add({
        kind: "emi",
        day: rand(2, 7),
        amount: Math.min(amt, Math.floor(cap / 100) * 100),
        payee: pick(["HDFC BANK", "BAJAJ FINSERV", "TATA CAPITAL", "ICICI BANK"]),
      });
    }
    // SIP — almost always present
    {
      const amt = Math.max(1000, Math.round((salary * (0.04 + Math.random() * 0.04)) / 500) * 500);
      add({
        kind: "sip",
        day: rand(5, 10),
        amount: Math.min(amt, Math.floor(room() / 500) * 500),
        payee: pick(SIP_AMCS),
      });
    }
    // Insurance — ~70%
    if (Math.random() < 0.7) {
      const amt = Math.round((salary * (0.015 + Math.random() * 0.02)) / 100) * 100;
      add({
        kind: "ins",
        day: rand(8, 14),
        amount: Math.min(amt, Math.floor(room() / 100) * 100),
        payee: pick(INSURERS),
      });
    }
    // Mobile postpaid — small fixed
    {
      const amt = Math.min(rand(299, 999), Math.floor(room()));
      add({ kind: "bill", day: rand(15, 22), amount: amt, payee: pick(TELCOS) });
    }
    return list;
  })();

  const buildRecurring = (m, isCreditUnused) => {
    if (isKotak) {
      const refMap = {
        sip:  () => ({ desc: `ACH D-${m.payee}-SIP-${digits(10)}`, ref: `NACH-${digits(12)}` }),
        ins:  () => ({ desc: `ACH D-${m.payee}-PREMIUM-${digits(10)}`, ref: `NACH-${digits(12)}` }),
        bill: () => ({ desc: `BIL/BillPay/${m.payee}/${digits(10)}`, ref: `BIL-${digits(12)}` }),
        emi:  () => ({ desc: `ACH D-${m.payee}-LOAN EMI-${digits(10)}`, ref: `NACH-${digits(12)}` }),
      };
      return refMap[m.kind]();
    }
    // SBI narration style
    const refMap = {
      sip:  () => ({ desc: `TO TRANSFER-INB ACH/${m.payee}/SIP/${digits(10)}-`, ref: `ACH DR ${refTo()}` }),
      ins:  () => ({ desc: `TO TRANSFER-INB ACH/${m.payee}/PREMIUM/${digits(10)}-`, ref: `ACH DR ${refTo()}` }),
      bill: () => ({ desc: `TO TRANSFER-INB BBPS/${m.payee}/${digits(10)}-`, ref: `BBPS ${refTo()}` }),
      emi:  () => ({ desc: `TO TRANSFER-INB ACH/${m.payee}/LOAN EMI/${digits(10)}-`, ref: `ACH DR ${refTo()}` }),
    };
    return refMap[m.kind]();
  };

  const creditNamePool = samplePool(NAMES, 4);            // ~4 recurring senders
  const debitNamePool  = samplePool(NAMES, 12);           // ~12 recurring payees
  const creditBankPool = samplePool(BANKS, 3);
  const debitBankPool  = samplePool(BANKS, 6);
  const creditSurPool  = samplePool(SURNAMES, 4);
  const debitSurPool   = samplePool(SURNAMES, 10);
  const merchantPool   = samplePool(MERCHANTS, 8);

  // Kotak-style transaction builders
  const kotakCounterparty = (isCredit) => {
    const namePool = isCredit ? creditNamePool : debitNamePool;
    const surPool  = isCredit ? creditSurPool  : debitSurPool;
    const r = Math.random();
    if (r < 0.50) return `${pick(namePool)} ${pick(surPool)}`;
    if (r < 0.70) return `Mr ${pick(namePool)} ${pick(surPool)}`;
    if (r < 0.85) return `${pick(namePool)}${pick(surPool).slice(0, 6)}`;
    return pick(merchantPool);
  };
  const ymd = (d) => {
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    return `${dd}-${mm}-${d.getFullYear()}`;
  };
  // ---- Kotak-style UPI builder (non-salary txns — debit + credit)
  const buildKotak = (_type, amt, isCredit) => {
    const cp = kotakCounterparty(isCredit);
    const rn = digits(12);
    const amtFields = { debit: isCredit ? 0 : amt, credit: isCredit ? amt : 0 };
    return {
      description: `UPI/${cp}/${rn}/${pick(UPI_SUFFIXES)}`,
      ref: `UPI-${rn}`,
      ...amtFields,
    };
  };

  // ---- SBI-style UPI builder. Real PDFs render as "NAME BANK" (space, not slash).
  // Example: BY TRANSFER-UPI/CR/797736543149/VINOD ICIC/9861185385/Payme-
  const buildSbi = (_type, amt, isCredit) => {
    const name = pick(isCredit ? creditNamePool : debitNamePool);
    const bank = pick(isCredit ? creditBankPool : debitBankPool);
    const amtFields = { debit: isCredit ? 0 : amt, credit: isCredit ? amt : 0 };
    const tail = upiTail();
    return isCredit
      ? {
          description: `BY TRANSFER-UPI/CR/${upiRef()}/${name} ${bank}/${tail}/Payme-`,
          ref: `TRANSFER FROM ${refFrom()}`,
          ...amtFields,
        }
      : {
          description: `TO TRANSFER-UPI/DR/${upiRef()}/${name} ${bank}/${tail}/Payme-`,
          ref: `TRANSFER TO ${refTo()}`,
          ...amtFields,
        };
  };

  // ---- Canara-style UPI builder. Reference narration:
  //   UPI/CR/979657726414/Meera Pillai/YBL/**hoh7p@pty/Payment // YBL96c5ef4175c845cb9d7c37dd416e0cf6 01:41:54
  //   UPI/DR/646105301974/Radhika Narayan/AXL/**79293@yespop/Payment // AXL9ff6d121002b4b6bace59db2ad494cc3 01:50:02
  const hex32 = () => {
    let s = "";
    for (let i = 0; i < 32; i++) s += "0123456789abcdef"[Math.floor(Math.random() * 16)];
    return s;
  };
  const handleTag = () => {
    const r = Math.random().toString(36).slice(2, 7);
    return r;
  };
  const hhmmss = () => {
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(rand(0, 23))}:${pad(rand(0, 59))}:${pad(rand(0, 59))}`;
  };
  const canaraCounterparty = () =>
    `${pick(CANARA_FIRST)} ${pick(CANARA_LAST)}`;
  const buildCanara = (_type, amt, isCredit, timeStr) => {
    const cp = canaraCounterparty();
    const refNo = digits(12);
    const prefix = pick(CANARA_HANDLE_PREFIX);
    const domain = prefix === "YBL" ? pick(CANARA_DOMAINS_YBL) : pick(CANARA_DOMAINS_AXL);
    const tag = handleTag();
    const t = timeStr || hhmmss();
    const descLine = `UPI/${isCredit ? "CR" : "DR"}/${refNo}/${cp}/\n${prefix}/**${tag}@${domain}/Payment //\n${prefix}${hex32()}\n${t}`;
    return {
      description: descLine,
      ref: refNo,
      time: t,
      debit: isCredit ? 0 : amt,
      credit: isCredit ? amt : 0,
    };
  };

  // ---- Axis-style builder. Reference narrations:
  //   NEFT/MB/AXOMB12146768824/Saniya/ICICI BANK LIMITED/OTHERS
  //   IMPS/P2A/512115293390/SPOTECHINFRA/X001681/ICICIBANKLTD/
  //   UPI/P2A/271532203461/SAKIB ./Aasif/Kotak Mahindra Bank
  //   UPI/P2M/400447539209/M/S.S S TECHNOLOGY  /Paymen/ICICI Bank
  //   MOB/TPFT/HAZEL DELIGHTFU/920020073041161
  //   NEFT/VARAH25128007005/NERUTI ENTERPRISE/THE VARACHHA COOPERA/FAST
  // "Init.Br" is mostly the account branch (≈70%); inward txns carry other codes.
  const axisInitBr = () => (Math.random() < 0.7 ? axisBranchCode : pick(AXIS_OTHER_BR));
  const buildAxis = (_type, amt, isCredit) => {
    const r = Math.random();
    const amtFields = { debit: isCredit ? 0 : amt, credit: isCredit ? amt : 0 };
    let description, chqNo = "", initBr = axisBranchCode;
    if (r < 0.42) {
      // NEFT mobile-banking transfer
      const tail = isCredit ? "" : pick(["OTHERS", "", "", "Payment"]);
      description = `NEFT/MB/AXOMB${digits(14)}/${pick(AXIS_FIRST)}/${pick(AXIS_BANKS)}/${tail}`;
      initBr = axisInitBr();
    } else if (r < 0.60) {
      // UPI person-to-person
      description = `UPI/P2A/${digits(12)}/${pick(AXIS_FIRST)} ./${pick(AXIS_FIRST)}/${pick(AXIS_BANKS)}`;
    } else if (r < 0.72) {
      // Mobile fund transfer (MOB/TPFT) — to a saved beneficiary account
      description = `MOB/TPFT/${pick(AXIS_ENTITIES)}/${digits(15)}`;
      initBr = axisInitBr();
    } else if (r < 0.83) {
      // IMPS person-to-account
      description = `IMPS/P2A/${digits(12)}/${pick(AXIS_ENTITIES)}/X${digits(6)}/${pick(AXIS_BANKS).replace(/\s+/g, "")}/`;
    } else if (r < 0.93) {
      // UPI person-to-merchant
      description = `UPI/P2M/${digits(12)}/${pick(AXIS_ENTITIES)}/Paymen/${pick(AXIS_BANKS)}`;
    } else {
      // Inward NEFT (FAST) — branch carries an external originating code
      description = `NEFT/${pick(AXIS_NEFT_PREFIX)}${digits(11)}/${pick(AXIS_ENTITIES)}/${pick(AXIS_BANKS)}/FAST`;
      initBr = axisInitBr();
    }
    // ~6% of debits are cheque withdrawals / counter transfers carrying a Chq No.
    if (!isCredit && Math.random() < 0.06) {
      chqNo = String(rand(63700, 63799));
      const who = pick(AXIS_ENTITIES);
      description = Math.random() < 0.5
        ? `SAK/CASH WDL/SAK${digits(9)}/${axisBranchCode}/SHASTRI N/SELF`
        : `TRF/${axisBranchCode}/${who} /${who}`;
      initBr = axisInitBr();
    }
    return { description, ref: chqNo, chqNo, initBr, ...amtFields };
  };

  // ---- SBI2 (JasperReports/OpenPDF) builder. Reference Details narration:
  //   BY TRANSFER-
  //   UPI/CR/562963745242/DINESH/
  //   UTIB/7454109098/Payme-
  // i.e. `{BY|TO} TRANSFER-UPI/{CR|DR}/{12d}/{NAME}/{BANK4}/{10d}/Payme-`.
  const buildSbi2 = (_type, amt, isCredit) => {
    const name = `${pick(NAMES)}${pick(SBI2_INITIALS)}`;
    const bank = pick(BANKS);
    const dir = isCredit ? "CR" : "DR";
    const verb = isCredit ? "BY" : "TO";
    return {
      description: `${verb} TRANSFER-\nUPI/${dir}/${upiRef()}/${name}/\n${bank}/${upiTail()}/Payme-`,
      ref: "-",
      debit: isCredit ? 0 : amt,
      credit: isCredit ? amt : 0,
    };
  };

  // ---- Bank of India builder. Reference Remarks narration:
  //   BY TRANSFER- UPI/CR/854261403162/MEENAK/CBIN/8444497794/Payme-
  //   TO TRANSFER- UPI/DR/813360409590/SHAHID/UTIB/8096582091/Payme-
  // i.e. `{BY|TO} TRANSFER- UPI/{CR|DR}/{12d}/{NAME6}/{BANK4}/{10d}/Payme-`.
  const boiName = () => pick(NAMES).toUpperCase().replace(/[^A-Z]/g, "").slice(0, 6);
  const buildBOI = (_t, amt, isCredit) => ({
    description: `${isCredit ? "BY" : "TO"} TRANSFER- UPI/${isCredit ? "CR" : "DR"}/${upiRef()}/${boiName()}/${pick(BANKS)}/${digits(10)}/Payme-`,
    ref: "-",
    debit: isCredit ? 0 : amt,
    credit: isCredit ? amt : 0,
  });

  const buildTxn = (type, amt, isCredit) =>
    isAxis ? buildAxis(type, amt, isCredit)
    : isSbi2 ? buildSbi2(type, amt, isCredit)
    : isBOI ? buildBOI(type, amt, isCredit)
    : isCanara ? buildCanara(type, amt, isCredit)
    : isKotak ? buildKotak(type, amt, isCredit)
    : buildSbi(type, amt, isCredit);

  // Per-day aggregates: enforce UPI caps across both debits and credits on a day.
  // Salary (NEFT) is excluded from these maps so it never eats UPI headroom.
  const dailyCount = new Map();
  const dailySum = new Map();
  const dailyRoom = (d) => {
    const k = dayKey(d);
    const used = dailySum.get(k) || 0;
    const cnt = dailyCount.get(k) || 0;
    return {
      countLeft: Math.max(0, UPI_DAILY_COUNT_CAP - cnt),
      amountLeft: Math.max(0, UPI_DAILY_CAP - used),
    };
  };
  const recordDaily = (d, amt) => {
    const k = dayKey(d);
    dailyCount.set(k, (dailyCount.get(k) || 0) + 1);
    dailySum.set(k, (dailySum.get(k) || 0) + amt);
  };

  // Anti-volatility: track recent credit so we don't drain it within 2 days.
  // Real accounts hold income for several days before discretionary spend,
  // which keeps Average Monthly Balance (AMB) high.
  let lastCreditDate = null;
  let lastCreditAmt = 0;

  for (let m = 0; m < months; m++) {
    let monthStart = new Date(cursor);
    let monthEnd = new Date(cursor);
    monthEnd.setMonth(monthEnd.getMonth() + 1);
    monthEnd.setDate(0);
    // Clamp first/last month to the actual statement window
    if (monthStart < startDate) monthStart = new Date(startDate);
    if (monthEnd > endDate) monthEnd = new Date(endDate);
    if (monthStart > monthEnd) { cursor.setMonth(cursor.getMonth() + 1); continue; }

    // --- Salary (salaried only; requires a positive monthly income) ---
    if (isSalaried && salary > 0) {
      // Random mode: anchor day ±1 (holiday/weekend nudge). Fixed mode: exact day.
      const drift = cfg.salaryType === "fixed" ? 0 : rand(-1, 1);
      const target = Math.min(Math.max(salaryAnchorDay + drift, 1), monthEnd.getDate());
      // Every month in the window gets a salary credit. Payday outside the
      // window (partial first/last month) is clamped to the nearest window edge.
      let salaryDate = new Date(monthStart.getFullYear(), monthStart.getMonth(), target);
      if (salaryDate < monthStart) salaryDate = new Date(monthStart);
      if (salaryDate <= monthEnd) {
        // Random mode: net salary varies ±2% month-to-month (TDS/LOP). Fixed mode: exact amount.
        const variance = cfg.salaryType === "fixed" ? 1 : 1 + (Math.random() * 0.04 - 0.02);
        const netSalary = Math.round(salary * variance * 100) / 100;
        const t = hhmmss();
        const salaryTxn = isCanara
          ? {
              description: `NEFT/CR/${digits(12)}/${employerTag}/\nSALARY\n${t}`,
              ref: digits(12),
              time: t,
              debit: 0,
              credit: netSalary,
            }
          : isKotak
          ? {
              description: `NEFT-${employerTag}-SALARY`,
              ref: `NEFT-${digits(12)}`,
              debit: 0,
              credit: netSalary,
            }
          : {
              description: `BY TRANSFER-NEFT*${salarySbinA}*${utrFor(salaryDate)}*${employerTag}*Salary-`,
              ref: `TRANSFER FROM ${refFrom()}`,
              debit: 0,
              credit: netSalary,
            };
        transactions.push({
          date: salaryDate,
          valueDate: salaryDate,
          ...salaryTxn,
        });
        lastCreditDate = salaryDate;
        lastCreditAmt = netSalary;
      }
    }

    // Self-employed/current accounts now flow purely through UPI in the random-
    // txn loop below. The legacy NEFT/RTGS/IMPS/GST block is removed because real
    // SBI UPI-churn statements (rakesh-style) show no NEFT/NACH/GST entries — all
    // inflow/outflow is UPI BY/TO TRANSFER. Monthly retained surplus is enforced
    // in STEP 2 (target closing balance) instead of by structured RTGS chunks.

    // --- Recurring autodebits (NACH/SI/BBPS) — fixed mandates fire monthly ---
    for (const m of recurringMandates) {
      let mDate = new Date(monthStart.getFullYear(), monthStart.getMonth(), Math.min(m.day, monthEnd.getDate()));
      if (mDate < monthStart) mDate = new Date(monthStart);
      if (mDate > monthEnd) continue;
      if (isCanara) {
        const t = hhmmss();
        transactions.push({
          date: mDate,
          valueDate: mDate,
          description: `NACH/DR/${digits(12)}/${m.payee.toUpperCase()}/\n${m.kind.toUpperCase()}\n${t}`,
          ref: digits(12),
          time: t,
          debit: m.amount,
          credit: 0,
        });
      } else {
        const built = buildRecurring(m);
        transactions.push({
          date: mDate,
          valueDate: mDate,
          description: built.desc,
          ref: built.ref,
          debit: m.amount,
          credit: 0,
        });
      }
    }

    // --- Axis monthly service charge + GST (current-account fee, ~day 18-23) ---
    if (isAxis) {
      const feeDay = Math.min(rand(18, 23), monthEnd.getDate());
      let feeDate = new Date(monthStart.getFullYear(), monthStart.getMonth(), feeDay);
      if (feeDate < monthStart) feeDate = new Date(monthStart);
      if (feeDate <= monthEnd) {
        transactions.push({
          date: feeDate, valueDate: feeDate,
          description: "Monthly Service Chrgs", ref: "", chqNo: "", initBr: axisBranchCode,
          debit: 100, credit: 0,
        });
        transactions.push({
          date: feeDate, valueDate: feeDate,
          description: "GST @18% on Monthly Service Chrgs", ref: "", chqNo: "", initBr: axisBranchCode,
          debit: 18, credit: 0,
        });
      }
    }

    // --- Random transactions spread over month ---
    const mandateCount = recurringMandates.length;
    const monthTxns = Math.max(3, (isSalaried ? perMonth - 1 : perMonth) - mandateCount);
    const dayFrom = monthStart.getDate();
    const dayTo = monthEnd.getDate();
    const txnDays = [];
    for (let i = 0; i < monthTxns; i++) {
      txnDays.push(rand(dayFrom, dayTo));
    }
    txnDays.sort((a, b) => a - b);

    // Current/self-employed: balance grows month over month, so credits slightly
    // outpace debits. Salaried savings: salary covers inflow, UPI is mostly spend.
    // Axis business runs flat (in≈out). Bias slightly to debits so the running
    // balance undershoots target; the credit adjuster (STEP 2) tops up to the
    // exact closing balance (it can add credits freely but can't remove debits).
    const creditProb = isAxis ? 0.44 : isBOI ? 0.5 : isCurrent ? 0.54 : 0.22;
    for (let i = 0; i < monthTxns; i++) {
      let tDate = new Date(monthStart.getFullYear(), monthStart.getMonth(), txnDays[i]);
      const isCredit = Math.random() < creditProb;
      const type = pickTxnType();
      let amt = amountForType(type);

      // Honor daily count + daily amount caps by nudging the date forward
      // until a day with headroom is found, then clipping amount to fit.
      let guard = 0;
      while (guard < 40) {
        const room = dailyRoom(tDate);
        if (room.countLeft > 0 && room.amountLeft >= 1) break;
        tDate = new Date(tDate.getFullYear(), tDate.getMonth(), tDate.getDate() + 1);
        if (tDate > monthEnd) { tDate = null; break; }
        guard++;
      }
      if (!tDate) continue;
      const room = dailyRoom(tDate);
      if (amt > room.amountLeft) amt = round2(room.amountLeft);

      // Volatility cap: project running balance up to this date and ensure a
      // single debit can't drain more than 30% of it. Also throttle debits
      // within 2 days of the latest credit so income doesn't immediately
      // disappear (AMB-killer pattern that triggers "instability" flags).
      if (!isCredit) {
        let projBal = openingBalance;
        for (const t of transactions) {
          if (t.date <= tDate) projBal += t.credit - t.debit;
        }
        // Current accounts churn — single-debit cap at 60% of running balance, no
        // "income hold" throttle. Savings accounts keep stricter AMB protection.
        let debitCap = isCurrent
          ? Math.max(500, projBal * 0.60)
          : Math.max(500, projBal * 0.30);
        if (!isCurrent && lastCreditDate) {
          const daysSince = Math.floor((tDate - lastCreditDate) / (24 * 3600 * 1000));
          if (daysSince <= 2) debitCap = Math.min(debitCap, lastCreditAmt * 0.25);
        }
        if (amt > debitCap) amt = round2(debitCap);
      }
      if (amt < 1) continue;

      const built = buildTxn(type, amt, isCredit);
      transactions.push({ date: tDate, valueDate: tDate, ...built });
      recordDaily(tDate, amt);
      if (isCredit) { lastCreditDate = tDate; lastCreditAmt = amt; }
    }

    // --- Quarterly interest credit (real SBI PDFs post on the 25th of the
    // last quarter month, e.g. 25 Mar / 25 Jun / 25 Sep / 25 Dec). Fall back
    // to monthEnd if the 25th has already passed by the time we reach this
    // partial month.
    if ((m + 1) % 3 === 0) {
      const intDay = Math.min(25, monthEnd.getDate());
      let intDate = new Date(monthStart.getFullYear(), monthStart.getMonth(), intDay);
      if (intDate < monthStart) intDate = new Date(monthStart);
      if (intDate > monthEnd) intDate = new Date(monthEnd);
      const base = Math.max(balance, salary * 2);
      const raw = (base * interestRate) / 400;
      const interest = Math.round(raw * (0.85 + Math.random() * 0.3) * 100) / 100;
      const qStart = new Date(intDate.getFullYear(), intDate.getMonth() - 2, 1);
      const intTxn = isCanara
        ? (() => {
            const t = hhmmss();
            return {
              description: `INT.PAID TILL ${ymd(intDate)}\n${t}`,
              ref: digits(12),
              time: t,
            };
          })()
        : isKotak
        ? {
            description: `Int.Pd:${cfg.accountNumber}:${ymd(qStart)} to ${ymd(intDate)}`,
            ref: "",
          }
        : { description: "CREDIT INTEREST--", ref: "" };
      transactions.push({
        date: intDate,
        valueDate: intDate,
        ...intTxn,
        debit: 0,
        credit: interest,
      });
    }

    cursor.setMonth(cursor.getMonth() + 1);
  }

  // Sort chronologically, stable by index
  transactions.sort((a, b) => a.date - b.date);

  // STEP 1 — enforce a running-balance floor. SBI metro savings AMB ≥ ₹3,000;
  // SBI SSBL (current account) requires ≥ ₹10,000 monthly threshold balance and
  // prefers ≥ ₹1,00,000 avg monthly balance. Use a higher floor for self-employed.
  const SBI_AMB_FLOOR = isSelfEmployed ? 25000 : 3000;
  const closingReq = parseFloat(cfg.closingBalance);
  const hasClosing = !Number.isNaN(closingReq);
  const MIN_BAL = hasClosing
    ? Math.max(Math.min(SBI_AMB_FLOOR, openingBalance, closingReq), 0)
    : Math.max(Math.min(SBI_AMB_FLOOR, openingBalance), 500);
  const applyMinBalCap = () => {
    let rb = openingBalance;
    const kept = [];
    for (const t of transactions) {
      if (t.debit) {
        const maxAllowed = rb - MIN_BAL;
        if (t.debit > maxAllowed) {
          if (maxAllowed < 1) continue;
          t.debit = Math.round(maxAllowed * 100) / 100;
        }
      }
      rb += t.credit - t.debit;
      kept.push(t);
    }
    transactions.length = 0;
    transactions.push(...kept);
    return rb;
  };
  let provBalance = applyMinBalCap();

  // STEP 2 — hit target closing balance (after cap, so math stays exact).
  // SBI loan policy prefers a non-decreasing balance trend. If the caller did
  // NOT specify a closing balance, synthesize one ≥ opening + 1 month of salary
  // so the statement shows healthy savings growth.
  const targetRaw = cfg.closingBalance;
  let targetClosing =
    targetRaw !== "" && targetRaw != null && !Number.isNaN(parseFloat(targetRaw))
      ? parseFloat(targetRaw)
      : null;
  if (targetClosing == null && isSalaried && salary > 0) {
    // Salaried: ~0.5-1× monthly salary saved per month across the window.
    const monthlySave = salary * (0.5 + Math.random() * 0.5);
    targetClosing = Math.round(openingBalance + monthlySave * months);
  }
  if (targetClosing == null && isSelfEmployed && monthlyTurnover > 0) {
    // Current/self-employed: 5-15% of monthly turnover retained per month.
    // rakesh-style PDFs show ~10% retention compounding over 6+ months
    // (1.29L → 17.84L on heavy UPI churn).
    const monthlyRetention = monthlyTurnover * (0.05 + Math.random() * 0.10);
    targetClosing = Math.round(openingBalance + monthlyRetention * months);
  }
  if (targetClosing != null) {
    let diff = Math.round((targetClosing - provBalance) * 100) / 100;

    // Respect UPI daily caps for adjuster chunks too. Pick a date, nudge
    // forward until that day has headroom, clip amount, then skip if none.
    const placeOnDate = (d, cap, isCredit) => {
      let day = new Date(d);
      let g = 0;
      while (g < 60) {
        const room = dailyRoom(day);
        if (room.countLeft > 0 && room.amountLeft >= 1) break;
        day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
        if (day > endDate) return false;
        g++;
      }
      const room = dailyRoom(day);
      let amt = Math.min(cap, room.amountLeft);
      if (amt < 1) return false;
      amt = Math.round(amt * 100) / 100;
      transactions.push({ date: day, valueDate: day, ...buildTxn(pickTxnType(), amt, isCredit) });
      recordDaily(day, amt);
      return amt;
    };

    if (diff > 0.01) {
      let remaining = diff;
      const chunkBase = Math.max(2000, Math.min(remaining / 10, 22000));
      const windowMs = endDate.getTime() - startDate.getTime();
      let guard = 0;
      while (remaining > 0.01 && guard < 800) {
        let amt = Math.round(chunkBase * (0.4 + Math.random() * 1.2) * 100) / 100;
        if (amt <= 0) amt = 1;
        if (amt > remaining) amt = Math.round(remaining * 100) / 100;
        const d = new Date(startDate.getTime() + Math.random() * windowMs);
        const placed = placeOnDate(d, amt, true);
        if (placed === false) { guard++; continue; }
        remaining = Math.round((remaining - placed) * 100) / 100;
        guard++;
      }
    } else if (diff < -0.01) {
      // All adjuster debits land at/after lateStartMs, so headroom is the lowest
      // running balance from that point on (not just the closing balance).
      // Widen the window (5d → 90d) until it can absorb the whole drain.
      let lateStartMs, headroom;
      for (const days of [5, 15, 30, 90]) {
        lateStartMs = Math.max(startDate.getTime(), endDate.getTime() - days * 24 * 3600 * 1000);
        let rbRun = openingBalance, minLate = Infinity;
        for (const t of transactions) {
          rbRun += t.credit - t.debit;
          if (t.date.getTime() >= lateStartMs) minLate = Math.min(minLate, rbRun);
        }
        if (minLate === Infinity) minLate = provBalance;
        headroom = Math.round((Math.min(minLate, provBalance) - MIN_BAL) * 100) / 100;
        if (headroom >= Math.abs(diff)) break;
      }
      let remaining = Math.min(Math.abs(diff), headroom);
      if (remaining > 0.01) {
        const chunkBase = Math.max(2000, Math.min(remaining / 8, 18000));
        const windowMs = endDate.getTime() - lateStartMs;
        let guard = 0;
        while (remaining > 0.01 && guard < 800) {
          let amt = Math.round(chunkBase * (0.4 + Math.random() * 1.2) * 100) / 100;
          if (amt <= 0) amt = 1;
          if (amt > remaining) amt = Math.round(remaining * 100) / 100;
          const d = new Date(lateStartMs + Math.random() * windowMs);
          const placed = placeOnDate(d, amt, false);
          if (placed === false) { guard++; continue; }
          remaining = Math.round((remaining - placed) * 100) / 100;
          guard++;
        }
      }
    }
    transactions.sort((a, b) => a.date - b.date);
  }

  const pad2 = (n) => String(n).padStart(2, "0");
  const fmtCanaraDateTime = (d, time) =>
    `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()} ${time || "00:00:00"}`;
  const fmtAxisDate = (d) => `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()}`;
  // Axis renders amounts WITHOUT thousands separators (e.g. 88600.70, not 88,600.70).
  const fmtAxisAmt = (n) => Number(n).toFixed(2);
  const fmtSlashDate = (d) => `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;

  let totalDebit = 0, totalCredit = 0, drCount = 0, crCount = 0;
  const rows = transactions.map((t) => {
    balance += t.credit - t.debit;
    totalDebit += t.debit || 0;
    totalCredit += t.credit || 0;
    if (t.debit) drCount++;
    if (t.credit) crCount++;
    if (isSbi2) {
      return {
        valueDate: fmtSlashDate(t.date),
        postDate: fmtSlashDate(t.valueDate),
        description: t.description,
        ref: t.ref || "-",
        debit: t.debit ? fmtAmt(t.debit) : "-",
        credit: t.credit ? fmtAmt(t.credit) : "-",
        balance: fmtAmt(balance),
      };
    }
    if (isAxis) {
      return {
        txnDate: fmtAxisDate(t.date),
        chqNo: t.chqNo || "",
        description: t.description,
        initBr: t.initBr || axisBranchCode,
        ref: t.chqNo || "",
        debit: t.debit ? fmtAxisAmt(t.debit) : "",
        credit: t.credit ? fmtAxisAmt(t.credit) : "",
        balance: fmtAxisAmt(balance),
      };
    }
    if (isBOI) {
      return {
        date: ymd(t.date),
        remark: t.description,
        debit: t.debit ? fmtAmt(t.debit) : "",
        credit: t.credit ? fmtAmt(t.credit) : "",
        balance: fmtAmt(balance),
      };
    }
    if (isCanara) {
      return {
        txnDate: fmtCanaraDateTime(t.date, t.time),
        valueDate: fmtDate(t.valueDate),
        chequeNo: t.ref,
        description: t.description,
        branchCode: canaraBranchCode,
        ref: t.ref,
        debit: t.debit ? fmtAmt(t.debit) : "",
        credit: t.credit ? fmtAmt(t.credit) : "",
        balance: fmtAmt(balance),
      };
    }
    return {
      txnDate: fmtDate(t.date),
      valueDate: fmtDate(t.valueDate),
      description: t.description,
      ref: t.ref,
      debit: t.debit ? fmtAmt(t.debit) : "",
      credit: t.credit ? fmtAmt(t.credit) : "",
      balance: fmtAmt(balance),
    };
  });

  return {
    rows,
    startDate: fmtDate(startDate),
    endDate: fmtDate(endDate),
    startDateDMY: fmtAxisDate(startDate),
    endDateDMY: fmtAxisDate(endDate),
    startDateSlash: fmtSlashDate(startDate),
    endDateSlash: fmtSlashDate(endDate),
    openingBalance: isAxis ? fmtAxisAmt(openingBalance) : fmtAmt(openingBalance),
    closingBalance: isAxis ? fmtAxisAmt(balance) : fmtAmt(balance),
    totalDebit: isAxis ? fmtAxisAmt(totalDebit) : fmtAmt(totalDebit),
    totalCredit: isAxis ? fmtAxisAmt(totalCredit) : fmtAmt(totalCredit),
    drCount,
    crCount,
    axisBranchCode,
    canaraBranchCode,
  };
}
