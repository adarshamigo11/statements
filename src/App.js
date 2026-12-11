import React, { useState, useRef, useEffect } from "react";
import { Input, Select, TextArea, Card } from "./components/FormField";
import SBIStatement from "./components/SBIStatement";
import KotakStatement from "./components/KotakStatement";
import CanaraStatement from "./components/CanaraStatement";
import AxisBankStatement from "./components/AxisBankStatement";
import BOIStatement from "./components/BOIStatement";
import SBI2Statement from "./components/SBI2Statement";
import Login from "./components/Login";
import { generateStatement } from "./utils/generator";
import { exportSBIStatement, exportKotakStatement, exportCanaraStatement, exportAxisBankStatement, exportSBI2Statement, exportBOIStatement } from "./utils/pdfExport";
import { subscribeSession, verifySession, releaseSession } from "./session";

const randDigits = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join("");

// Canara product name pool (real Canara savings product codes/names)
const CANARA_PRODUCTS = [
  "1628 - Canara Angel - Lavender",
  "1611 - Canara Saving - Regular",
  "1635 - Canara Premium SB",
  "1612 - Canara Saving - General",
  "1620 - Canara SB - Salary",
];
const CANARA_BRANCH_NAMES = [
  "BANGARASIA","MP NAGAR","ARERA COLONY","NEW MARKET","KOLAR ROAD",
  "JAYANAGAR","MG ROAD","KORAMANGALA","INDIRANAGAR","WHITEFIELD",
];
// Kotak branch names — format "City - Locality" (verified from ref PDF)
const KOTAK_BRANCHES = [
  "Bhopal - Hamedia Road","Bangalore - MG Road","Pune - Camp","Mumbai - Andheri",
  "Delhi - Connaught Place","Hyderabad - Banjara Hills","Chennai - T Nagar",
  "Kolkata - Park Street","Ahmedabad - CG Road","Jaipur - C Scheme",
];

const initial = () => ({
  format: "SBI",
  period: "3",
  dateMode: "preset",
  startDate: "",
  endDate: "",
  salutation: "Mr.",
  holderName: "RAHUL SHARMA",
  accountNumber: randDigits(13),
  ifsc: "SBIN00" + randDigits(5),
  branch: "MG ROAD BRANCH, BANGALORE",
  address: "123, 4th Cross, Indiranagar\n.\nBangalore\nKarnataka - 560038",
  micr: randDigits(9),
  cif: randDigits(11),
  ckyc: "XXXXXXXXXX" + randDigits(4),
  nomination: "Yes",
  accountType: "Saving",
  accountDescription: "REGULAR SB CHQ-INDIVIDUALS",
  interestRate: "2.5",
  employmentType: "salaried",
  monthlyIncome: "75000",
  employer: "Infosys Limited",
  openingBalance: (50000 + Math.floor(Math.random() * 100000)).toString(),
  closingBalance: "",
  salaryType: "fixed",
  salaryDate: "1",
  monthlyTurnover: "400000",
  businessName: "SHARMA TRADERS",
  // Canara-only fields
  productName: CANARA_PRODUCTS[0],
  customerId: randDigits(9),
  // Kotak-only fields
  branchPhone: "9522" + randDigits(6),
  crn: randDigits(3),
  accountStatus: "Active",
  // Axis-only fields
  jointHolder: "-",
  registeredMobile: "XXXXXX" + randDigits(4),
  registeredEmail: "CFXXXX05@GMAIL.COM",
  pan: "KUFPS8719P",
  scheme: "CA - BUSINESS SELECT",
  nominee: "Y",
  initBr: "3886",
  // SBI2-only fields
  email: "sonu@gmail.com",
  branchName: "Biaora",
  branchCode: "10808",
  branchEmail: "SBI.10808@SBI.CO.IN",
  branchAddress: "ANAND RESIDENCY, A.B. ROAD,\nBIAORA, DISTRICT RAJGARH,\nMADHYA PRADESH,",
  product: "-",
  accountOpenDate: "09/05/2022",
  currency: "INR",
});

export default function App() {
  const [auth, setAuth] = useState(() => {
    const user = localStorage.getItem("auth_user");
    const sid = localStorage.getItem("auth_sid");
    return user && sid ? { user, sid } : null;
  });
  const [cfg, setCfg] = useState(initial());
  const [data, setData] = useState(null);
  const [errors, setErrors] = useState([]);
  const previewRef = useRef(null);

  // Firestore real-time listener — pushes when another device claims this
  // account (or our session doc is removed). One initial verify guards the
  // cold-start case where the listener hasn't connected yet.
  useEffect(() => {
    if (!auth) return;
    let cancelled = false;
    const forceSignOut = () => {
      if (cancelled) return;
      cancelled = true;
      localStorage.removeItem("auth_user");
      localStorage.removeItem("auth_sid");
      setAuth(null);
      alert("You were signed out — this account logged in on another device.");
    };
    verifySession(auth.user, auth.sid).then((ok) => {
      if (!ok) forceSignOut();
    });
    const unsubscribe = subscribeSession(auth.user, auth.sid, forceSignOut);
    return () => { cancelled = true; unsubscribe(); };
  }, [auth]);

  if (!auth) return <Login onAuth={setAuth} />;
  const authUser = auth.user;

  const handleLogout = async () => {
    try { await releaseSession(auth.user, auth.sid); } catch (e) {}
    localStorage.removeItem("auth_user");
    localStorage.removeItem("auth_sid");
    setAuth(null);
  };

  const update = (k) => (v) => setCfg((s) => ({ ...s, [k]: v }));

  // Format switcher — patches format-dependent defaults so IFSC/account-number
  // pattern, salutation etc. line up with the chosen bank's conventions.
  const setFormat = (newFormat) => {
    setCfg((s) => {
      if (newFormat === s.format) return s;
      const patch = { format: newFormat };
      if (newFormat === "Canara") {
        const bc = (s.branchCode && /^\d{4}$/.test(s.branchCode)) ? s.branchCode : randDigits(4);
        // Canara IFSC: CNRB0 + zero-padded 6-digit branch code (e.g. CNRB0002633)
        patch.salutation = "";
        patch.branchCode = bc;
        patch.ifsc = "CNRB0" + bc.padStart(6, "0");
        // Canara account number: branch code prefix + 9 digits = 13-digit total
        if (!s.accountNumber || s.accountNumber.length !== 13 || s.accountNumber.slice(0, 4) !== bc) {
          patch.accountNumber = bc + randDigits(9);
        }
        if (!CANARA_PRODUCTS.includes(s.productName)) patch.productName = CANARA_PRODUCTS[0];
        if (!s.customerId || !/^\d{9}$/.test(s.customerId)) patch.customerId = randDigits(9);
      } else if (newFormat === "Kotak") {
        // Kotak IFSC: KKBK0 + zero-padded 6-digit branch code (e.g. KKBK0005891)
        const bc = (s.branchCode && /^\d{4}$/.test(s.branchCode)) ? s.branchCode : randDigits(4);
        patch.salutation = "";
        patch.branchCode = bc;
        patch.ifsc = "KKBK0" + bc.padStart(6, "0");
        // Kotak account number: typically 10 digits
        if (!s.accountNumber || s.accountNumber.length !== 10) {
          patch.accountNumber = randDigits(10);
        }
        if (!KOTAK_BRANCHES.includes(s.branch)) patch.branch = KOTAK_BRANCHES[0];
        if (!s.branchPhone || !/^\d{10}$/.test(s.branchPhone)) patch.branchPhone = "9522" + randDigits(6);
        if (!s.crn || !/^\d{3}$/.test(s.crn)) patch.crn = randDigits(3);
      } else if (newFormat === "AxisBank") {
        // Axis IFSC: UTIB0 + zero-padded 6-digit branch code (e.g. UTIB0003886)
        const bc = (s.initBr && /^\d{1,4}$/.test(s.initBr)) ? s.initBr : String(Math.floor(1000 + Math.random() * 9000));
        patch.salutation = "";
        patch.initBr = bc;
        patch.ifsc = "UTIB0" + bc.padStart(6, "0");
        // Axis account number: 15 digits
        if (!s.accountNumber || s.accountNumber.length !== 15) {
          patch.accountNumber = randDigits(15);
        }
        if (!s.customerId || !/^\d{9}$/.test(s.customerId)) patch.customerId = randDigits(9);
      } else if (newFormat === "SBI2") {
        // SBI2: IFSC SBIN0 + 6-digit branch code, 11-digit account
        const bc = (s.branchCode && /^\d{3,6}$/.test(s.branchCode)) ? s.branchCode : "10808";
        patch.salutation = s.salutation || "Mr.";
        patch.branchCode = bc;
        patch.ifsc = "SBIN0" + bc.padStart(6, "0");
        if (!s.accountNumber || s.accountNumber.length !== 11) patch.accountNumber = randDigits(11);
        if (!s.cif || !/^\d{11}$/.test(s.cif)) patch.cif = randDigits(11);
      } else if (newFormat === "BOI") {
        // Bank of India IFSC: BKID0 + zero-padded 6-digit branch code (BKID0009007)
        const bc = (s.branchCode && /^\d{1,6}$/.test(s.branchCode)) ? s.branchCode : randDigits(4);
        patch.salutation = "";
        patch.branchCode = bc;
        patch.ifsc = "BKID0" + bc.padStart(6, "0");
        // BOI account number: 15 digits
        if (!s.accountNumber || s.accountNumber.length !== 15) patch.accountNumber = randDigits(15);
        if (!s.customerId || !/^\d{9}$/.test(s.customerId)) patch.customerId = randDigits(9);
      } else if (newFormat === "SBI") {
        // Restore SBI-style defaults
        patch.salutation = s.salutation || "Mr.";
        patch.ifsc = "SBIN00" + randDigits(5);
        patch.accountNumber = randDigits(13);
      }
      return { ...s, ...patch };
    });
  };

  const isCanara = cfg.format === "Canara";
  const isKotak = cfg.format === "Kotak";
  const isSbi = cfg.format === "SBI";
  const isAxis = cfg.format === "AxisBank";
  const isSbi2 = cfg.format === "SBI2";
  const isBOI = cfg.format === "BOI";

  const validate = () => {
    const e = [];
    if (cfg.dateMode === "custom") {
      if (!cfg.startDate || !cfg.endDate) e.push("Pick both start and end dates.");
      else if (cfg.endDate < cfg.startDate) e.push("End date is before start date.");
    }
    if (cfg.employmentType === "salaried") {
      if (!(parseFloat(cfg.monthlyIncome) > 0)) e.push("Monthly income must be greater than 0.");
      const d = Number(cfg.salaryDate);
      if (cfg.salaryType === "fixed" && !(Number.isInteger(d) && d >= 1 && d <= 28))
        e.push("Salary credit date must be a whole number from 1 to 28.");
    } else if (!(parseFloat(cfg.monthlyTurnover) > 0)) e.push("Monthly turnover must be greater than 0.");
    if (!(parseFloat(cfg.openingBalance) >= 0)) e.push("Opening balance must be 0 or more.");
    if (cfg.closingBalance !== "" && !(parseFloat(cfg.closingBalance) >= 0)) e.push("Closing balance must be 0 or more.");
    return e;
  };

  const handleGenerate = () => {
    const e = validate();
    setErrors(e);
    if (e.length) return;
    setData(generateStatement(cfg));
    setTimeout(() => previewRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
  };

  const handleDownload = async () => {
    if (!data) return;
    if (cfg.format === "SBI") await exportSBIStatement(cfg, data);
    else if (cfg.format === "SBI2") await exportSBI2Statement(cfg, data);
    else if (cfg.format === "Kotak") await exportKotakStatement(cfg, data);
    else if (cfg.format === "AxisBank") await exportAxisBankStatement(cfg, data);
    else if (cfg.format === "BOI") await exportBOIStatement(cfg, data);
    else await exportCanaraStatement(cfg, data);
  };

  return (
    <div className="min-h-screen bg-gray-100 py-4 sm:py-8 px-3 sm:px-4">
      <div className="max-w-6xl mx-auto">
        <header className="mb-6 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Bank Statement Generator</h1>
            <p className="text-xs sm:text-sm text-gray-600">Generate realistic SBI / Kotak 811 bank statements with preview & PDF export.</p>
          </div>
          <div className="flex items-center gap-3 text-xs sm:text-sm">
            <span className="text-gray-600">Signed in as <b>{authUser}</b></span>
            <button
              onClick={handleLogout}
              className="text-blue-600 hover:text-blue-800 font-semibold"
            >
              Sign out
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div>
            <Card title="Configuration">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select label="Bank Statement Format" value={cfg.format} onChange={setFormat}
                  options={[
                    { value: "SBI", label: "SBI Style" },
                    { value: "SBI2", label: "SBI Style 2" },
                    { value: "Kotak", label: "Kotak 811" },
                    { value: "Canara", label: "Canara Bank" },
                    { value: "AxisBank", label: "Axis Bank" },
                    { value: "BOI", label: "Bank of India" },
                  ]} />
                <Select label="Date Mode" value={cfg.dateMode} onChange={update("dateMode")}
                  options={[
                    { value: "preset", label: "Preset Period" },
                    { value: "custom", label: "Custom Date Range" },
                  ]} />
                {cfg.dateMode === "preset" ? (
                  <Select label="Statement Period" value={cfg.period} onChange={update("period")}
                    options={[
                      { value: "3", label: "3 Months" },
                      { value: "6", label: "6 Months" },
                      { value: "12", label: "12 Months" },
                    ]} />
                ) : (
                  <>
                    <Input label="Start Date" type="date" value={cfg.startDate} onChange={update("startDate")} />
                    <Input label="End Date" type="date" value={cfg.endDate} onChange={update("endDate")} />
                  </>
                )}
              </div>
            </Card>

            <Card title="Account Details">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Salutation used by SBI + SBI2 display. Canara + Kotak omit it. */}
                {(isSbi || isSbi2) && (
                  <Select label="Salutation" value={cfg.salutation} onChange={update("salutation")}
                    options={[
                      { value: "Mr.", label: "Mr." },
                      { value: "Mrs.", label: "Mrs." },
                      { value: "Ms.", label: "Ms." },
                      { value: "", label: "None" },
                    ]} />
                )}
                <Input label="Account Holder Name" value={cfg.holderName} onChange={update("holderName")} />
                <Input label="Account Number" value={cfg.accountNumber} onChange={update("accountNumber")}
                  placeholder={isKotak ? "10 digits" : isCanara ? "13 digits" : (isAxis || isBOI) ? "15 digits" : ""} />
                <Input label="IFSC Code" value={cfg.ifsc} onChange={update("ifsc")} />
                <Input label="Branch Name" value={cfg.branch} onChange={update("branch")} />
                <TextArea label={isCanara ? "Address (Canara: line 1 = name, line 2 = S/O ..., etc.)" : "Address"} value={cfg.address} onChange={update("address")} />
                <Input label="MICR Code" value={cfg.micr} onChange={update("micr")} />

                {/* Common Account Type / Nomination — shown for SBI + Kotak (Canara + Axis hide) */}
                {!isCanara && !isAxis && !isBOI && (
                  <>
                    <Select label="Nomination Registered" value={cfg.nomination} onChange={update("nomination")}
                      options={[{ value: "Yes", label: "Yes" }, { value: "No", label: "No" }]} />
                    <Select label="Account Type" value={cfg.accountType} onChange={update("accountType")}
                      options={[{ value: "Saving", label: "Saving" }, { value: "Current", label: "Current" }]} />
                  </>
                )}

                {/* Bank of India-only fields */}
                {isBOI && (
                  <>
                    <Input label="Customer ID" value={cfg.customerId} onChange={update("customerId")}
                      placeholder="9-digit customer id" />
                    <Input label="Branch Code" value={cfg.branchCode} onChange={update("branchCode")}
                      placeholder="drives IFSC BKID0..." />
                  </>
                )}

                {/* Canara-only fields */}
                {isCanara && (
                  <>
                    <Input label="Customer Id" value={cfg.customerId} onChange={update("customerId")}
                      placeholder="9-digit customer id" />
                    <Input label="Branch Code" value={cfg.branchCode} onChange={update("branchCode")}
                      placeholder="4-digit (e.g. 2633)" />
                    <Select label="Product Name" value={cfg.productName} onChange={update("productName")}
                      options={CANARA_PRODUCTS.map((p) => ({ value: p, label: p }))} />
                  </>
                )}

                {/* Kotak-only fields */}
                {isKotak && (
                  <>
                    <Input label="Branch Phone Number" value={cfg.branchPhone} onChange={update("branchPhone")}
                      placeholder="10-digit phone (e.g. 9522262613)" />
                    <Input label="CRN Suffix" value={cfg.crn} onChange={update("crn")}
                      placeholder='3 digits — displayed as "xxxxxx<NNN>"' />
                    <Select label="Account Status" value={cfg.accountStatus} onChange={update("accountStatus")}
                      options={[{ value: "Active", label: "Active" }, { value: "Dormant", label: "Dormant" }, { value: "Inactive", label: "Inactive" }]} />
                  </>
                )}

                {/* Axis-only fields */}
                {isAxis && (
                  <>
                    <Input label="Customer ID" value={cfg.customerId} onChange={update("customerId")}
                      placeholder="9-digit customer id" />
                    <Input label="Branch Code (Init. Br)" value={cfg.initBr} onChange={update("initBr")}
                      placeholder="e.g. 3886 (drives IFSC UTIB0...)" />
                    <Input label="PAN" value={cfg.pan} onChange={update("pan")} placeholder="e.g. KUFPS8719P" />
                    <Input label="CKYC Number" value={cfg.ckyc} onChange={update("ckyc")} />
                    <Input label="Scheme" value={cfg.scheme} onChange={update("scheme")} placeholder="e.g. CA - BUSINESS SELECT" />
                    <Input label="Joint Holder" value={cfg.jointHolder} onChange={update("jointHolder")} placeholder='"-" if none' />
                    <Input label="Registered Mobile No" value={cfg.registeredMobile} onChange={update("registeredMobile")} placeholder="XXXXXX5486" />
                    <Input label="Registered Email ID" value={cfg.registeredEmail} onChange={update("registeredEmail")} />
                    <Select label="Nominee Registered" value={cfg.nominee} onChange={update("nominee")}
                      options={[{ value: "Y", label: "Y" }, { value: "N", label: "N" }]} />
                  </>
                )}

                {/* SBI2-only fields */}
                {isSbi2 && (
                  <>
                    <Input label="Email" value={cfg.email} onChange={update("email")} placeholder="sonu@gmail.com" />
                    <Input label="Branch Name" value={cfg.branchName} onChange={update("branchName")} placeholder="Biaora" />
                    <Input label="Branch Code" value={cfg.branchCode} onChange={update("branchCode")} placeholder="e.g. 10808 (drives IFSC SBIN0...)" />
                    <Input label="Branch Email ID" value={cfg.branchEmail} onChange={update("branchEmail")} />
                    <Input label="Branch Phone" value={cfg.branchPhone} onChange={update("branchPhone")} />
                    <TextArea label="Branch Address" value={cfg.branchAddress} onChange={update("branchAddress")} />
                    <Input label="CIF Number" value={cfg.cif} onChange={update("cif")} placeholder="11 digits" />
                    <Input label="CKYCR Number" value={cfg.ckyc} onChange={update("ckyc")} />
                    <Input label="MICR Code" value={cfg.micr} onChange={update("micr")} />
                    <Input label="Nominee Name" value={cfg.nominee} onChange={update("nominee")} placeholder="XXXXXXXXXX" />
                    <Input label="Account Open Date" value={cfg.accountOpenDate} onChange={update("accountOpenDate")} placeholder="09/05/2022" />
                    <Input label="Product" value={cfg.product} onChange={update("product")} />
                    <Select label="Account Status" value={cfg.accountStatus} onChange={update("accountStatus")}
                      options={[{ value: "OPEN", label: "OPEN" }, { value: "CLOSED", label: "CLOSED" }, { value: "DORMANT", label: "DORMANT" }]} />
                  </>
                )}

                {/* SBI-only fields */}
                {isSbi && (
                  <>
                    <Input label="CIF Number" value={cfg.cif} onChange={update("cif")} />
                    <Input label="CKYC Number" value={cfg.ckyc} onChange={update("ckyc")} />
                    <Input label="Interest Rate (% p.a.)" value={cfg.interestRate} onChange={update("interestRate")} />
                    <Input label="Account Description" value={cfg.accountDescription} onChange={update("accountDescription")} />
                  </>
                )}
              </div>
            </Card>
          </div>

          <div>
            <Card title="Income / Salary">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select label="Employment Type" value={cfg.employmentType} onChange={update("employmentType")}
                  options={[
                    { value: "salaried", label: "Salaried" },
                    { value: "self_employed", label: "Self-Employed" },
                  ]} />
                <Input label="Opening Balance" value={cfg.openingBalance} onChange={update("openingBalance")} type="number" />
                <Input label="Closing Balance (optional)" value={cfg.closingBalance} onChange={update("closingBalance")} type="number" placeholder="Leave empty for auto" />
                {cfg.employmentType === "salaried" && (
                  <>
                    <Input label="Monthly Income" value={cfg.monthlyIncome} onChange={update("monthlyIncome")} type="number" />
                    <Input label="Employer Name" value={cfg.employer} onChange={update("employer")} />
                    <Select label="Salary Credit Type" value={cfg.salaryType} onChange={update("salaryType")}
                      options={[{ value: "random", label: "Random Salary Date" }, { value: "fixed", label: "Fixed Date Each Month" }]} />
                    {cfg.salaryType === "fixed" && (
                      <Input label="Salary Credit Date (1-28)" value={cfg.salaryDate} onChange={update("salaryDate")} type="number" />
                    )}
                  </>
                )}
                {cfg.employmentType === "self_employed" && (
                  <>
                    <Input label="Monthly Turnover" value={cfg.monthlyTurnover} onChange={update("monthlyTurnover")} type="number" placeholder="≥ 3,33,333 for SBI SSBL" />
                    <Input label="Business Name" value={cfg.businessName} onChange={update("businessName")} placeholder="e.g. SHARMA TRADERS" />
                  </>
                )}
              </div>
            </Card>

            <Card title="Action">
              {errors.length > 0 && (
                <ul className="mb-3 text-sm text-red-600 list-disc pl-5">
                  {errors.map((m) => <li key={m}>{m}</li>)}
                </ul>
              )}
              <div className="flex flex-col sm:flex-row gap-3">
                <button onClick={handleGenerate}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg shadow">
                  Generate Statement
                </button>
                {data && (
                  <button onClick={handleDownload}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg shadow">
                    Download Statement
                  </button>
                )}
              </div>
            </Card>
          </div>
        </div>

        {data && (
          <div ref={previewRef} className="mt-8">
            <h2 className="text-lg font-bold text-gray-800 mb-3">Preview</h2>
            <div className="overflow-auto bg-gray-300 p-4 rounded-lg shadow-inner flex justify-center">
              <div className="statement-sheet shadow-lg">
                {cfg.format === "SBI" ? (
                  <SBIStatement cfg={cfg} data={data} />
                ) : cfg.format === "SBI2" ? (
                  <SBI2Statement cfg={cfg} data={data} />
                ) : cfg.format === "Kotak" ? (
                  <KotakStatement cfg={cfg} data={data} />
                ) : cfg.format === "AxisBank" ? (
                  <AxisBankStatement cfg={cfg} data={data} />
                ) : cfg.format === "BOI" ? (
                  <BOIStatement cfg={cfg} data={data} />
                ) : (
                  <CanaraStatement cfg={cfg} data={data} />
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
