import { useState } from "react";

function App() {
  const [smiles, setSmiles] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);
    try {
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
    </div>
  );
}

export default App;
