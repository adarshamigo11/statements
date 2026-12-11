import React from "react";

// On-screen preview for the Bank of India "Detailed Statement" format.
// Mirrors the PDF layout (exportBOIStatement): centered title, date, a bordered
// account-info box (outer rule only), bold transaction-filter rows, and a
// bordered Sr/Date/Remarks/Debit/Credit/Balance table with ₹ balances.
export default function BOIStatement({ cfg, data }) {
  const pad = (n) => String(n).padStart(2, "0");
  const today = new Date();
  const genDate = `${pad(today.getDate())}/${pad(today.getMonth() + 1)}/${today.getFullYear()}`;
  const name = cfg.salutation ? `${cfg.salutation} ${cfg.holderName}` : cfg.holderName;
  const addr = (cfg.address || "").split("\n").map((s) => s.trim()).filter(Boolean);
  const txnFrom = data?.startDateDMY || data?.startDate || "-";
  const txnTo = data?.endDateDMY || data?.endDate || "-";
  const rows = data?.rows || [];

  const cell = { border: "1px solid #000", padding: "8px 10px", fontSize: 11, verticalAlign: "top", lineHeight: "15px" };
  const labelCell = { padding: "5px 8px", fontSize: 11.5, color: "#111", whiteSpace: "nowrap" };

  return (
    <div
      className="bg-white text-black"
      style={{ width: "210mm", minHeight: "297mm", padding: "14mm 12mm", fontFamily: "Helvetica, Arial, sans-serif", color: "#000" }}
    >
      {/* Logo top-right */}
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 28 }}>
        <img src="/boi-logo.png" alt="Bank of India" style={{ width: 200, height: "auto", display: "block" }} crossOrigin="anonymous" />
      </div>

      {/* Title */}
      <div style={{ textAlign: "center", fontSize: 22, fontWeight: 700, marginBottom: 28 }}>Detailed Statement</div>

      {/* Generation date */}
      <div style={{ textAlign: "right", fontSize: 11.5, fontWeight: 700, marginBottom: 10 }}>Date: {genDate}</div>

      {/* Account info box — outer border only */}
      <table style={{ width: "100%", borderCollapse: "collapse", border: "1px solid #000", marginBottom: 22 }}>
        <tbody>
          <tr>
            <td style={{ ...labelCell, width: "20%" }}>Account holder name:</td>
            <td style={{ ...labelCell, width: "22%" }}>{name}</td>
            <td style={{ ...labelCell, width: "22%" }}>Account holder address:</td>
            <td style={{ ...labelCell, width: "36%" }}>
              {addr[0]}{addr[1] ? <div>{addr[1]}</div> : null}
            </td>
          </tr>
          <tr>
            <td style={labelCell}>Customer ID:</td>
            <td style={labelCell}>{cfg.customerId}</td>
            <td style={labelCell}>IFSC:</td>
            <td style={labelCell}>{cfg.ifsc}</td>
          </tr>
          <tr>
            <td style={labelCell}>Account number:</td>
            <td style={labelCell}>{cfg.accountNumber}</td>
            <td style={labelCell}>Branch Name:</td>
            <td style={labelCell}>{cfg.branch}</td>
          </tr>
        </tbody>
      </table>

      {/* Transaction filter block */}
      <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 16, lineHeight: "22px" }}>
        <div style={{ display: "flex" }}>
          <span style={{ width: 180 }}>Transaction Date</span>
          <span style={{ width: 200 }}>from: {txnFrom}</span>
          <span>to: {txnTo}</span>
        </div>
        <div style={{ display: "flex" }}>
          <span style={{ width: 180 }}>Amount</span>
          <span style={{ width: 200 }}>from: -</span>
          <span>to: -</span>
        </div>
        <div style={{ display: "flex" }}>
          <span style={{ width: 180 }}>Cheque</span>
          <span style={{ width: 200 }}>from: -</span>
          <span>to: -</span>
        </div>
        <div>Transaction type: All</div>
      </div>

      {/* Transaction table */}
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th style={{ ...cell, width: "7%", textAlign: "left" }}>Sr No</th>
            <th style={{ ...cell, width: "9%", textAlign: "left" }}>Date</th>
            <th style={{ ...cell, width: "32%", textAlign: "left" }}>Remarks</th>
            <th style={{ ...cell, width: "13%", textAlign: "left" }}>Debit</th>
            <th style={{ ...cell, width: "13%", textAlign: "left" }}>Credit</th>
            <th style={{ ...cell, width: "16%", textAlign: "left" }}>Balance</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td style={cell}>{i + 1}</td>
              <td style={cell}>{r.date}</td>
              <td style={{ ...cell, wordBreak: "break-all" }}>{r.remark ?? r.description}</td>
              <td style={{ ...cell, textAlign: "right" }}>{r.debit}</td>
              <td style={{ ...cell, textAlign: "right" }}>{r.credit}</td>
              <td style={{ ...cell, textAlign: "right" }}>{r.balance ? `₹ ${r.balance}` : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ marginTop: 18, fontSize: 10.5, lineHeight: "16px" }}>
        <div style={{ fontWeight: 700 }}>NOTE:</div>
        Any discrepancy in the account statement should be notified to the bank within period of 30 days of generation of statement. It will be
        treated that the entries/contents of this statement are checked and found correct by you, if no such complaint is made within the period
        stated above. Please do not share your ATM, Card details, PIN, OTP and Passwords with anyone else. Bank never asks for such details.
      </div>
    </div>
  );
}
