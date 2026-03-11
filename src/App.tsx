import { useState } from "react";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";

function App() {
  // State to control which page shows
  const [loggedIn, setLoggedIn] = useState(false);

  return (
    <>
      {loggedIn ? <Dashboard /> : <Login onLogin={() => setLoggedIn(true)} />}
    </>
  );
}

export default App;