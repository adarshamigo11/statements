import React from "react";

const RED = "#EE272F";
const LABEL = "#9FA1A4";

function InfoRow({ label, value }) {
  return (
    <div style={{ display: "flex", marginBottom: 7, fontSize: 12, lineHeight: "16px" }}>
      <div style={{ color: LABEL, width: 160, flexShrink: 0 }}>{label}</div>
      <div style={{ color: "#111", fontWeight: 700 }}>{value}</div>
    </div>
  );
}

export default function KotakStatement({ cfg, data }) {
  const addressLines = (cfg.address || "").split("\n").filter((l) => l.trim() !== "" && l.trim() !== ".");
  // Kotak statements show name WITHOUT salutation prefix.
  const nameDisplay = cfg.holderName;
  const crnSuffix = (cfg.crn && /^\d{3}$/.test(cfg.crn)) ? cfg.crn : (cfg.accountNumber || "").slice(-3);
  const crn = "xxxxxx" + crnSuffix;
  const dateRange = `${data.startDate} - ${data.endDate}`;
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const genStr = `Statement Generated on ${data.endDate}, ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const branchPhone = cfg.branchPhone || ("9522" + (cfg.accountNumber || "000000").slice(-6));
  const accountStatus = cfg.accountStatus || "Active";

  return (
    <div
      className="bg-white text-black"
      style={{
        width: "210mm",
        minHeight: "297mm",
        padding: "18mm 14mm 14mm",
        fontFamily: "Helvetica, Arial, sans-serif",
        color: "#111",
        fontSize: 11,
      }}
    >
      {/* Header with dual logos (real brand assets) */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 36 }}>
        <img src="/kotak-811-logo.png" alt="kotak 811" style={{ height: 38, width: "auto" }} crossOrigin="anonymous" />
        <img src="/kotak-mahindra-logo.png" alt="Kotak Mahindra Bank" style={{ height: 38, width: "auto" }} crossOrigin="anonymous" />
      </div>

      {/* Title */}
      <div style={{ fontSize: 38, fontWeight: 700, color: "#111", lineHeight: "42px", marginBottom: 4 }}>
        Account Statement
      </div>
      <div style={{ fontSize: 13, color: "#111", marginBottom: 36 }}>{dateRange}</div>

      {/* Two-column info */}
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
        <div style={{ width: "52%" }}>
          <div style={{ fontSize: 26, fontWeight: 700, color: "#111", lineHeight: "30px" }}>{nameDisplay}</div>
          <div style={{ fontSize: 13, color: LABEL, marginTop: 2, marginBottom: 26 }}>CRN {crn}</div>
          {addressLines.map((ln, i) => (
            <div key={i} style={{ fontSize: 12, lineHeight: "17px", color: "#111" }}>{ln}</div>
          ))}
        </div>
        <div style={{ width: "44%", marginTop: 4 }}>
          <InfoRow label="Account No." value={cfg.accountNumber} />
          <InfoRow label="Account Type" value={cfg.accountType === "Current" ? "Current" : "Savings"} />
          <InfoRow label="Branch" value={cfg.branch} />
          <InfoRow label="Branch Phone Number" value={branchPhone} />
          <div style={{ height: 10 }} />
          <InfoRow label="Account Status" value={accountStatus} />
          <InfoRow label="Nominee Registered" value={cfg.nomination} />
          <div style={{ height: 10 }} />
          <InfoRow label="Currency" value="INDIAN RUPEE" />
        </div>
      </div>

      {/* MICR / IFSC */}
      <div style={{ fontSize: 12, marginBottom: 16 }}>
        <span style={{ color: LABEL }}>MICR </span>
        <span style={{ fontWeight: 700 }}>{cfg.micr}</span>
        <span style={{ color: LABEL, marginLeft: 22 }}>IFSC Code </span>
        <span style={{ fontWeight: 700 }}>{cfg.ifsc}</span>
      </div>

      {/* Transactions table */}
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 10.5 }}>
        <thead>
          <tr>
            <th colSpan={7} style={{ background: RED, color: "#fff", padding: "9px 0", fontSize: 14, fontWeight: 500, textAlign: "center" }}>
              Savings Account Transactions
            </th>
          </tr>
          <tr style={{ background: LABEL, color: "#fff" }}>
            {["#","Date","Description","Chq/Ref. No.","Withdrawal (Dr.)","Deposit (Cr.)","Balance"].map((h, i, arr) => (
              <th key={i} style={{
                padding: "7px 6px",
                fontWeight: 500,
                fontSize: 11,
                textAlign: i >= 4 ? "right" : (i === 0 ? "center" : "left"),
                borderRight: i < arr.length - 1 ? "1px solid #fff" : "none",
              }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={cellStyle("center")}>-</td>
            <td style={cellStyle("left")}>-</td>
            <td style={cellStyle("left")}>Opening Balance</td>
            <td style={cellStyle("left")}>-</td>
            <td style={cellStyle("right")}>-</td>
            <td style={cellStyle("right")}>-</td>
            <td style={cellStyle("right")}>{data.openingBalance}</td>
          </tr>
          {data.rows.map((r, i) => (
            <tr key={i}>
              <td style={cellStyle("center")}>{i + 1}</td>
              <td style={cellStyle("left")}>{r.txnDate}</td>
              <td style={cellStyle("left", true)}>{r.description}</td>
              <td style={cellStyle("left")}>{r.ref || "-"}</td>
              <td style={cellStyle("right")}>{r.debit || ""}</td>
              <td style={cellStyle("right")}>{r.credit || ""}</td>
              <td style={cellStyle("right")}>{r.balance}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Footer */}
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 20, fontSize: 10, color: "#111" }}>
        <div>{genStr}</div>
        <div>Page 1 of 1</div>
      </div>
    </div>
  );
}

function cellStyle(align, wrap) {
  return {
    padding: "6px 6px",
    textAlign: align,
    verticalAlign: "top",
    borderBottom: "1px solid #9FA1A4",
    fontSize: 10,
    wordBreak: wrap ? "break-word" : "normal",
  };
}
