import React from "react";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import Shell from "./components/Shell.jsx";
import { Forgot, Login, Register } from "./pages/Auth.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Messages from "./pages/Messages.jsx";
import Profile from "./pages/Profile.jsx";
import Security from "./pages/Security.jsx";
import { Audit, Settings, Users } from "./pages/Admin.jsx";
import Legacy from "./pages/Legacy.jsx";
import { HOME } from "./routes.js";

// Modules métier non encore migrés : affichés tels quels (même logique, mêmes données).
const L = (fn) => <Legacy render={fn} />;
const W = window;
const LEGACY = {
  "/cv": (v, q, c) => W.CVEditor.mount(v, c),
  "/emplois": (v, q, c) => W.JobsUI.student(v, q, c),
  "/candidatures": (v, q, c) => W.JobsUI.entreprise(v, q, c),
  "/coord/candidatures": (v, q, c) => W.JobsUI.coord(v, q, c),
  "/offres": (v, q, c) => W.JobsUI.offers(v, q, c),
  "/agenda": (v, q, c) => W.JobsUI.agenda(v, q, c),
  "/cohorte": (v, q, c) => W.CohorteUI.student(v, q, c),
  "/coord/cohorte": (v, q, c) => W.CohorteUI.coord(v, q, c),
  "/admin/referentiels": (v, q, c) => W.SURef.adminView(v, q, c),
  "/universite/codes": (v, q, c) => W.StageUI.uniCodes(v, q, c),
  "/universite/cotations": (v, q, c) => W.StageUI.uniCotations(v, q, c),
  "/stagiaires": (v, q, c) => W.StageUI.entInterns(v, q, c),
  "/stage-academique": (v, q, c) => W.StageUI.studentStage(v, q, c),
  "/stages/messages": (v, q, c) => W.StageUI.threads(v, q, c),
  "/actualites": (v, q, c) => W.NewsUI.page(v, q, c),
  "/e-valve": (v, q, c) => W.NewsUI.valve(v, q, c),
};

function Guard({ roles, children }) {
  const me = window.SU.current();
  if (!me) return <Navigate to="/connexion" replace />;
  if (roles && !roles.includes(me.role)) return <Navigate to={HOME(me)} replace />;
  return children;
}
function Public({ children }) {
  const me = window.SU.current();
  return me ? <Navigate to={HOME(me)} replace /> : children;
}
const ADMIN = ["superadmin"];

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/connexion" element={<Public><Login /></Public>} />
        <Route path="/inscription" element={<Public><Register /></Public>} />
        <Route path="/mot-de-passe" element={<Public><Forgot /></Public>} />
        <Route element={<Guard><Shell /></Guard>}>
          <Route path="/tableau" element={<Dashboard />} />
          <Route path="/admin" element={<Guard roles={ADMIN}><Dashboard /></Guard>} />
          <Route path="/universite" element={<Guard roles={["universite"]}><Dashboard extra={(v, q, c) => W.StageUI.uniHome(v, q, c)} /></Guard>} />
          <Route path="/messages" element={<Messages />} />
          <Route path="/profil" element={<Profile />} />
          <Route path="/admin/utilisateurs" element={<Guard roles={ADMIN}><Users /></Guard>} />
          <Route path="/admin/securite" element={<Guard roles={ADMIN}><Security /></Guard>} />
          <Route path="/admin/journal" element={<Guard roles={ADMIN}><Audit /></Guard>} />
          <Route path="/admin/parametres" element={<Guard roles={ADMIN}><Settings /></Guard>} />
          {Object.entries(LEGACY).map(([p, fn]) => <Route key={p} path={p} element={L(fn)} />)}
        </Route>
        <Route path="*" element={<Guard><HomeRedirect /></Guard>} />
      </Routes>
    </HashRouter>
  );
}
const HomeRedirect = () => <Navigate to={HOME(window.SU.current())} replace />;
