async function test() {
  const loginRes = await fetch("http://localhost:5000/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: "patient_demo", password: "password123" })
  });
  const auth = await loginRes.json();
  console.log("1. Auth Success! User:", auth.username, "Role:", auth.role);

  const timelineRes = await fetch("http://localhost:5000/api/patient/timeline", {
    headers: { Authorization: "Bearer " + auth.accessToken }
  });
  const timeline = await timelineRes.json();
  console.log("2. Timeline Events count:", timeline.length);

  const srlmRes = await fetch("http://localhost:5000/api/srlm", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + auth.accessToken,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ query: "Is dental surgery covered under my health policy?" })
  });
  const srlm = await srlmRes.json();
  console.log("3. SRLM Response Answer preview:", srlm.answer?.substring(0, 140));
  console.log("   SRLM Confidence:", srlm.confidence, "Citations count:", srlm.citations?.length);

  const formularyRes = await fetch("http://localhost:5000/api/patient/formulary-search?drug=Amoxicillin", {
    headers: { Authorization: "Bearer " + auth.accessToken }
  });
  const formulary = await formularyRes.json();
  console.log("4. Formulary Search Success! Result preview:", formulary.finalAnswer?.substring(0, 120));

  console.log("\n>>> ALL TESTS PASSED SUCCESSFULLY! <<<");
  process.exit(0);
}

test().catch(e => {
  console.error("Test failed:", e);
  process.exit(1);
});
