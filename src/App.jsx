import { BrowserRouter, Routes, Route } from "react-router-dom";
import CLMDataRecords from "./pages/CLMDataRecords";
import { useCongaSEAuth } from "congase-auth-provider";
import { useEffect } from "react";
import { setAuthData } from "./api/loginPlatformAuth";


function App() {

  const auth = useCongaSEAuth();
  useEffect(() => {
    setAuthData(auth);
  }, [auth]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/"  element={<CLMDataRecords />}/>
      </Routes>
    </BrowserRouter>
  );
}

export default App;