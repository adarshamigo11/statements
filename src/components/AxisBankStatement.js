import React from "react";

// Axis Bank "Business Select" current-account statement.
// Reference page: A4 (210 × 297 mm). Logo centered, two-column info header,
// bordered transaction grid with OPENING/TRANSACTION TOTAL/CLOSING rows,
// charge-breakup table, legal block + legends.

function cell(align = "left", opts = {}) {
  return {
    border: "1px solid #000",
    padding: "2px 4px",
    fontSize: "9pt",
    textAlign: align,
    verticalAlign: "top",
    wordBreak: "break-word",
    lineHeight: "11px",
    ...opts,
  };
}

export default function AxisBankStatement({ cfg, data }) {
  const name = (cfg.holderName || "").toUpperCase();
  const addressLines = (cfg.address || "")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l !== "");

  const accNo = cfg.accountNumber || "";

  // Right-column items, positioned on the reference row grid (row 0 = name).
  const LH = 16; // px per line (≈13pt reference spacing)
  const rightItems = [
    ["Customer ID", cfg.customerId, 5],
    ["IFSC Code", cfg.ifsc, 6],
    ["MICR Code", cfg.micr, 7],
    ["Nominee Registered", cfg.nominee || "Y", 8],
    ["PAN", cfg.pan || "", 10],
    ["CKYC No", cfg.ckyc, 11],
  ];

  return (
    <div
      className="bg-white text-black"
      style={{
        width: "210mm",
        minHeight: "297mm",
        padding: "12mm 12mm",
        fontFamily: "'Times New Roman', Georgia, serif",
        color: "#000",
      }}
    >
      {/* Logo — centered, reference size 62.2 x 14.3mm */}
      <div style={{ textAlign: "center", marginTop: "2mm", marginBottom: "6mm" }}>
        <img src="/axis-logo.png" alt="Axis Bank" style={{ height: "14.3mm", width: "62.2mm" }} crossOrigin="anonymous" />
      </div>

      {/* Account info header — coordinate-matched to reference (left stack + absolute right column) */}
      <div style={{ position: "relative", fontSize: "9pt", lineHeight: `${LH}px`, marginBottom: "3mm" }}>
        {/* Left column */}
        <div style={{ height: `${LH}px` }}>
          <span style={{ fontWeight: 700, borderBottom: "1px solid #000" }}>{name}</span>
        </div>
        <div style={{ height: `${LH}px` }}>Joint Holder:- {cfg.jointHolder || "-"}</div>
        {addressLines.map((l, i) => (
          <div key={i} style={{ height: `${LH}px` }}>{l}</div>
        ))}
        <div style={{ height: `${LH}px` }} />
        <div style={{ height: `${LH}px` }}>Registered Mobile No: {cfg.registeredMobile || ""}</div>
        <div style={{ height: `${LH}px` }}>Registered Email ID: {cfg.registeredEmail || ""}</div>
        <div style={{ height: `${LH}px` }}>Scheme: {cfg.scheme || "CA - BUSINESS SELECT"}</div>
        <div style={{ height: `${LH}px` }}>Currency: INR</div>
        {/* Right column — absolutely placed on the reference row grid */}
        {rightItems.map(([lab, val, row], i) => (
          <div key={i} style={{ position: "absolute", right: 0, top: `${row * LH}px`, height: `${LH}px` }}>
            {lab}: {val}
          </div>
        ))}
      </div>

      {/* Statement title */}
      <div style={{ textAlign: "center", fontWeight: 700, fontSize: "10pt", marginBottom: "4mm" }}>
        Statement of Axis Account No: {accNo} for the period (From: {data.startDateDMY}  To: {data.endDateDMY})
      </div>

      {/* Transaction table */}
      <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
        <colgroup>
          <col style={{ width: "11%" }} />
          <col style={{ width: "8%" }} />
          <col style={{ width: "37%" }} />
          <col style={{ width: "12%" }} />
          <col style={{ width: "12%" }} />
          <col style={{ width: "13%" }} />
          <col style={{ width: "7%" }} />
        </colgroup>
        <thead>
          <tr>
            {["Tran Date", "Chq No", "Particulars", "Debit", "Credit", "Balance", "Init. Br"].map((h, i) => (
              <th key={i} style={cell(i >= 3 && i <= 5 ? "right" : "left", { fontWeight: 700, padding: "4px 4px" })}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {/* Opening balance */}
          <tr>
            <td style={cell()}></td>
            <td style={cell()}></td>
            <td style={cell("left", { fontWeight: 700 })}>OPENING BALANCE</td>
            <td style={cell("right")}></td>
            <td style={cell("right")}></td>
            <td style={cell("right", { fontWeight: 700 })}>{data.openingBalance}</td>
            <td style={cell("center")}></td>
          </tr>
          {data.rows.map((r, i) => (
            <tr key={i}>
              <td style={cell("left")}>{r.txnDate}</td>
              <td style={cell("center")}>{r.chqNo}</td>
              <td style={cell("left")}>{r.description}</td>
              <td style={cell("right")}>{r.debit}</td>
              <td style={cell("right")}>{r.credit}</td>
              <td style={cell("right")}>{r.balance}</td>
              <td style={cell("center")}>{r.initBr}</td>
            </tr>
          ))}
          {/* Transaction total */}
          <tr>
            <td style={cell()}></td>
            <td style={cell()}></td>
            <td style={cell("left", { fontWeight: 700 })}>TRANSACTION TOTAL</td>
            <td style={cell("right", { fontWeight: 700 })}>{data.totalDebit}</td>
            <td style={cell("right", { fontWeight: 700 })}>{data.totalCredit}</td>
            <td style={cell("right")}></td>
            <td style={cell("center")}></td>
          </tr>
          {/* Closing balance */}
          <tr>
            <td style={cell()}></td>
            <td style={cell()}></td>
            <td style={cell("left", { fontWeight: 700 })}>CLOSING BALANCE</td>
            <td style={cell("right")}></td>
            <td style={cell("right")}></td>
            <td style={cell("right", { fontWeight: 700 })}>{data.closingBalance}</td>
            <td style={cell("center")}></td>
          </tr>
        </tbody>
      </table>

      {/* Charge breakup */}
      <div style={{ textAlign: "center", fontWeight: 700, fontSize: "9pt", margin: "8mm 0 3mm" }}>
        Charge breakup of Axis Account No :{accNo} for the period (From : {data.startDateDMY} To : {data.endDateDMY})
      </div>
      <table style={{ width: "85%", margin: "0 auto", borderCollapse: "collapse", tableLayout: "fixed" }}>
        <thead>
          <tr>
            {["Sr. No.", "Period", "Recover Date", "Charge Type", "Total(RS).", "Charges(RS)."].map((h, i) => (
              <th key={i} style={cell("center", { fontWeight: 700, padding: "4px 4px" })}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={cell("center")}>1</td>
            <td style={cell("center")}>{(data.startDateDMY || "").slice(3)}</td>
            <td style={cell("center")}>{data.startDateDMY}</td>
            <td style={cell("center")}>Monthly Service Charge</td>
            <td style={cell("center")}>100</td>
            <td style={cell("center")}>100</td>
          </tr>
        </tbody>
      </table>

      {/* Legal block */}
      <div style={{ fontSize: "9pt", lineHeight: "14px", marginTop: "6mm" }}>
        <div>1. The 'charges' in the above statement indicate the net chargeable amount for the month. However the actual charge debited to the account might have elements of past unrecoverd charge also.</div>
        <div style={{ marginTop: "2mm" }}>2. The chargeable amount is exclusive of Goods and Serivce Tax.</div>
        <div style={{ marginTop: "4mm" }}>Unless the constituent notifies the bank immediately of any discrepancy found by him/her in this statement of Account, it will be taken that he/she has found the account correct.</div>
        <div style={{ marginTop: "3mm" }}>The closing balance as shown/displayed includes not only the credit balance and / or overdraft limit, but also funds which are under clearing. It excludes the amount marked as lien, if any. Hence the closing balance displayed may not be the effective available balance. For any further clarifications, please contact the Branch.</div>
        <div style={{ marginTop: "3mm" }}>We would like to reiterate that, as a policy, Axis Bank never asks you to share, disclose, or revalidate your login Id, password or debit card number  number through emails OR phone call Further,we would like to reiterate that Axis Bank shall not be liable for any losses arising from you sharing/disclosing of your login id, password and debit card number to anyone. Please co-operate by forwarding all such suspicious/spam emails, if received by you, to customer.service@axis.bank.in</div>
        <div style={{ marginTop: "3mm" }}>Deposit Insurance and Credit Guarantee Corporation (DICGC) insurance cover is applicable in all Banks' deposits, such as savings, current, fixed, recurring etc* up to maximum amount of Rs 5 Lakh including principal &amp; interest both* (* exceptions and details please refer www.dicgc.org.in )</div>
        <div style={{ marginTop: "4mm" }}>REGISTERED OFFICE - AXIS BANK LTD,TRISHUL,Opp. Samartheswar Temple, Near Law Garden, Ellisbridge, Ahmedabad . 380006.</div>
      </div>

      {/* Legends */}
      <div style={{ fontSize: "9pt", lineHeight: "14px", marginTop: "5mm" }}>
        <div style={{ fontWeight: 700 }}>Legends :</div>
        {[
          "ICONN-Transaction trough Internet Banking",
          "VMT-ICON-Visa Money Transfer through Internet Banking",
          "AUTOSWEEP-Transfer to linked fixed deposit",
          "REV SWEEP-Interest on Linked fixed Deposit",
          "SWEEP TRF-Transfer from Linked Fixed Deposit / Account",
          "VMT-Visa Money Transfer through ATM",
          "CWDR-Cash Withdrawal through ATM",
          "PUR-POS purchase",
          "TIP/ SCG-Surcharge on usage of debit card at pumps/railway ticket purchase or hotel tips",
          "RATE.DIFF-Difference in rates on usage of card internationally",
          "CLG-Cheque Clearing Transaction",
          "EDC-Credit transaction through EDC Machine",
          "SETU -Seamless electronic fund transfer through AXIS Bank",
          "Int.pd-Interest paid to customer",
          "Int.Coll-Interest collected from the customer",
        ].map((l, i) => (
          <div key={i}>{l}</div>
        ))}
      </div>

      <div style={{ fontSize: "9pt", marginTop: "5mm" }}>This is a system generated output and requires no signature.</div>
      <div style={{ textAlign: "center", fontWeight: 700, fontSize: "9pt", margin: "5mm 0" }}>++++ End of Statement ++++</div>
    </div>
  );
}
