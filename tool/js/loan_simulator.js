'use strict'
{
  const storageKey = 'kuma-kosaku_loan';

  // --------------------------------------------------
  // アコーディオン付与
  // --------------------------------------------------
  function toggleAccordion(el) {
    const body = el.nextElementSibling;
    body.style.display = (body.style.display === "block") ? "none" : "block";
  }

  // --------------------------------------------------
  // 繰り上げ返済行の動作
  // --------------------------------------------------
  function addPrepayRow() {
    const tbody = document.querySelector("#prepayTable tbody");
    const row = document.createElement("tr");

    row.innerHTML = `
    <td><input type="month" class="pp-month"></td>
    <td><input type="number" class="pp-amount">（万円）</td>
    <td>
      <select class="pp-type">
        <option value="shorten">期間短縮</option>
        <option value="reduce">返済額軽減</option>
      </select>
    </td>
    <td><button onclick="this.parentNode.parentNode.remove()">削除</button></td>
  `;
    tbody.appendChild(row);
  }

  // --------------------------------------------------
  // 元利均等方式の計算式
  // --------------------------------------------------
  function calcMonthlyPayment(principal, annualRate, months) {
    const r = annualRate / 12;
    return Math.floor(principal * r / (1 - Math.pow(1 + r, -months)));
  }

  // --------------------------------------------------
  // ローン返済シミュの実行
  // --------------------------------------------------
  function simulate() {
    const loanAmount = Number(document.getElementById("loanAmount").value) * 10000;
    const interestRate = Number(document.getElementById("interestRate").value) / 100;
    const loanYears = Number(document.getElementById("loanYears").value);
    const startMonth = document.getElementById("startMonth").value;
    const [startY, startM] = startMonth.split("-").map(Number);
    const discountRate = Number(document.getElementById("discountRate").value) / 100;
    const discountYears = Number(document.getElementById("discountYears").value);

    const totalMonths = loanYears * 12;
    const discountMonths = discountYears * 12;

    let balance = loanAmount;
    let monthlyRate;
    let monthlyPayment;

    // 初期返済額（優遇金利適用）
    monthlyRate = discountRate / 12;
    monthlyPayment = calcMonthlyPayment(balance, discountRate, totalMonths);

    // 繰上げ返済データ
    const prepayList = [];
    document.querySelectorAll("#prepayTable tbody tr").forEach(row => {
      const m = row.querySelector(".pp-month").value;
      const amt = Number(row.querySelector(".pp-amount").value) * 10000;
      const type = row.querySelector(".pp-type").value;
      if (m) {
        const [y, mm] = m.split("-").map(Number);
        prepayList.push({ year: y, month: mm, amount: amt, type });
      }
    });

    // 結果格納
    const result = {};
    let yearCounter = 0;

    for (let i = 0; i < totalMonths; i++) {
      const year = startY + Math.floor((startM - 1 + i) / 12);
      const month = ((startM - 1 + i) % 12) + 1;

      // 金利の判定
      if (i < discountMonths) {
        monthlyRate = discountRate / 12;
      } else {
        // 優遇期間終了していれば、返済額を再計算
        monthlyRate = interestRate / 12;
        if (i === discountMonths) {
          const remainMonths = totalMonths - i;
          monthlyPayment = calcMonthlyPayment(balance, interestRate, remainMonths);
        }
      }
      // 利息
      const interest = Math.floor(balance * monthlyRate);
      // 元金
      let principal = monthlyPayment - interest;
      if (principal < 0) principal = 0;

      // 今月の返済額確定
      const paymentThisMonth = monthlyPayment;

      // 月々の返済の計算
      balance -= principal;
      if (balance < 0) balance = 0;

      // 繰上げ返済チェック
      const pp = prepayList.find(p => p.year === year && p.month === month);
      if (pp) {
        balance -= pp.amount;
        if (balance < 0) balance = 0;

        if (pp.type === "shorten") {
          // 期間短縮：返済額はそのままなので計算なし
        } else {
          // 返済額軽減：残り期間で再計算する
          const remainMonths = totalMonths - (i + 1); // 金額反映は翌月からなので+1
          monthlyPayment = calcMonthlyPayment(
            balance,
            (i < discountMonths ? discountRate : interestRate),
            remainMonths
          );
        }
      }

      // 年ごとにまとめる
      if (!result[year]) result[year] = [];
      result[year].push({
        ym: `${year}-${String(month).padStart(2, "0")}`,
        monthlyPayment: paymentThisMonth,
        principal,
        interest,
        balance
      });

      if (balance <= 0) break;
    }

    // アコーディオン表示
    const resultDiv = document.getElementById("result-area");
    resultDiv.innerHTML = "";

    Object.keys(result).forEach(year => {
      // アコーディオンのヘッダ
      const header = document.createElement("summary");
      header.className = "acc-header";
      header.textContent = `${year}年（${result[year][0].ym} の支払から）`;
      header.style.cursor = 'pointer';
      header.style.fontWeight = 'bold';
      header.onclick = () => toggleAccordion(header);
      
      // 1年分表示
      const body = document.createElement("div");
      body.className = "acc-body";
      let html = `
      <table><thead>
        <tr><th>年月</th><th>返済額</th><th>（元金分）</th><th>（利息分）</th><th>残高</th></tr>
      </thead><tbody>
      `;

      result[year].forEach(r => {
        html += `
        <tr>
          <td>${r.ym}</td>
          <td>${r.monthlyPayment.toLocaleString()}</td>
          <td>${r.principal.toLocaleString()}</td>
          <td>${r.interest.toLocaleString()}</td>
          <td>${r.balance.toLocaleString()}</td>
        </tr>
      `;
      });
      html += "</tbody></table>";
      body.innerHTML = html;
      resultDiv.appendChild(header);
      resultDiv.appendChild(body);
    });
    // 入力内容の保存
    saveSettings();
  }

  // --------------------------------------------------
  // 入力情報の保存
  // --------------------------------------------------
  function saveSettings() {
    const loanAmount = Number(document.getElementById("loanAmount").value);
    const interestRate = Number(document.getElementById("interestRate").value);
    const loanYears = Number(document.getElementById("loanYears").value);
    const startMonth = document.getElementById("startMonth").value;
    const discountRate = Number(document.getElementById("discountRate").value);
    const discountYears = Number(document.getElementById("discountYears").value);
    // 繰上げ返済の入力部分
    const prepayList = [];
    document.querySelectorAll("#prepayTable tbody tr").forEach(row => {
      const ppmon = row.querySelector(".pp-month").value;
      const amt = Number(row.querySelector(".pp-amount").value);
      const type = row.querySelector(".pp-type").value;
      if (ppmon) {
        const [y, mm] = ppmon.split("-").map(Number);
        prepayList.push({ year: y, month: mm, amount: amt, type });
      }
    });

    const data = {
      loanAmount,
      interestRate,
      discountRate,
      startMonth,
      discountYears,
      loanYears,
      prepayList
    };
    localStorage.setItem(storageKey, JSON.stringify(data));
  }

  // --------------------------------------------------
  // 入力情報の復元
  // --------------------------------------------------
  function loadSettings() {
    const data = JSON.parse(localStorage.getItem(storageKey));
    if (!data) {
      // 保存情報がなければスルー
      return;
    }

    document.getElementById("loanAmount").value = data.loanAmount;
    document.getElementById("interestRate").value = data.interestRate;
    document.getElementById("discountRate").value = data.discountRate;
    document.getElementById("startMonth").value = data.startMonth;
    document.getElementById("discountYears").value = data.discountYears;
    document.getElementById("loanYears").value = data.loanYears;

    // 繰上げ返済テーブルをクリア
    const tbody = document.querySelector("#prepayTable tbody");
    tbody.innerHTML = "";
    // 繰上げ返済テーブルを復元
    data.prepayList.forEach(pp => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
      <td><input type="month" class="pp-month" value="${pp.year}-${String(pp.month).padStart(2, "0")}"></td>
      <td><input type="number" class="pp-amount" value="${pp.amount}">（万円）</td>
      <td>
        <select class="pp-type">
          <option value="shorten" ${pp.type === "shorten" ? "selected" : ""}>期間短縮</option>
          <option value="reduce" ${pp.type === "reduce" ? "selected" : ""}>返済額軽減</option>
        </select>
      </td>
      <td><button onclick="this.parentNode.parentNode.remove()">削除</button></td>
    `;
      tbody.appendChild(tr);
    });
  }

  document.getElementById('addPrepayRow').addEventListener('click', addPrepayRow);
  document.getElementById('simulate').addEventListener('click', simulate);
  document.addEventListener('DOMContentLoaded', loadSettings);
}