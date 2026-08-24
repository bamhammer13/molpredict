import { useState, useEffect } from "react";

function App() {
  const [smiles, setSmiles] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [jobId, setJobId] = useState(null);
  const [batchResults, setBatchResults] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    const molecules = smiles
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    setError("");
    setResult(null);
    setJobId(null);
    setBatchResults(null);
    setLoading(true);
    try {
      if (molecules.length > 1) {
        const response = await fetch("/predict/batch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ smiles_list: molecules }),
        });
        const data = await response.json();
        setJobId(data.job_id);
        return;
      }

      const response = await fetch("/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ smiles }),
      });

      if (!response.ok) {
        const err = await response.json();
        setError(`Error: ${err.detail}`);
        return;
      }

      const data = await response.json();
      setResult(data);
    } catch (networkE) {
      console.error(networkE);
      setError("Couldn't get the prediction");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    if (!jobId) return;

    setLoading(true);
    let cancelled = false;

    const timer = setInterval(async () => {
      try {
        const response = await fetch(`/jobs/${jobId}`);
        const job = await response.json();
        if (cancelled) return;
        if (job.status === "finished") {
          clearInterval(timer);
          setBatchResults(job.result);
          setLoading(false);
        } else if (job.status === "failed") {
          clearInterval(timer);
          setError("Batch job failed");
          setLoading(false);
        }
      } catch (networkE) {
        console.error(networkE);
        if (cancelled) return;
        clearInterval(timer);
        setError("Lost contact with the job");
        setLoading(false);
      }
    }, 500);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [jobId]);
  return (
    <div>
      <form onSubmit={handleSubmit}>
        <input value={smiles} onChange={(e) => setSmiles(e.target.value)} />
        <button type="submit">Predict</button>
      </form>
      {loading && <p>Predicting...</p>}
      {error && <p>{error}</p>}
      {result && (
        <>
          <p>Predicted logS: {result.logS.toFixed(3)}</p>
          {result.measured ? (
            <p>
              Measured result: {result.measured.measured}
              {" ("}
              {result.measured.in_training
                ? "Model trained on this molecule"
                : "Not trained on"}
              {")"}
            </p>
          ) : (
            <p>Not in dataset</p>
          )}
          <img
            src={`/draw?smiles=${encodeURIComponent(result.smiles)}`}
            alt={`Structure of ${result.smiles}`}
            width="200"
          />
        </>
      )}
      {batchResults && (
        <table border="1">
          <thead>
            <tr>
              <th>Structure</th>
              <th>Prediction</th>
            </tr>
          </thead>
          <tbody>
            {batchResults.map((r) => (
              <tr key={r.smiles}>
                {r.error ? (
                  <>
                    <td>-</td>
                    <td>
                      {r.smiles}: {r.error}
                    </td>
                  </>
                ) : (
                  <>
                    <td>
                      <img
                        src={`/draw?smiles=${encodeURIComponent(r.smiles)}`}
                        alt={`Structure of ${r.smiles}`}
                        width="150"
                      />
                    </td>
                    <td>
                      <p>Predicted logS: {r.logS.toFixed(3)}</p>
                      {r.measured && (
                        <p>
                          Measured: {r.measured.measured.toFixed(3)}
                          {" ("}
                          {r.measured.in_training ? "trained on" : "held out"}
                          {")"}
                        </p>
                      )}
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default App;
