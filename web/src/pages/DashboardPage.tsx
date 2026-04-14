export function DashboardPage() {
  return (
    <div>
      <h1>Dashboard</h1>
      <p className="muted">
        Disposable syringe operations: manage items, inventory, procurement, production, and QA batch release
        (India-first, CDSCO-oriented data model).
      </p>
      <div className="grid cards">
        <div className="card">
          <h3>Inventory &amp; lots</h3>
          <p>Receive stock into quarantine; QA approves lots to available.</p>
        </div>
        <div className="card">
          <h3>Production</h3>
          <p>Release orders, consume component lots, output FG batch in quarantine.</p>
        </div>
        <div className="card">
          <h3>QA</h3>
          <p>Submit and approve batch releases for quarantine lots.</p>
        </div>
      </div>
    </div>
  );
}
