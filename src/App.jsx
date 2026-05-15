import Lobby from "./videocallui/lobby";
import SocketProvider from "./socket";
import VideoCall from "./videocallui/videocall";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

const App = () => {
  return (
    <div className="App">
      <Router>
        <SocketProvider>
          <Routes>
            <Route path="/" element={<Lobby />} />
            <Route path="/videocall" element={<VideoCall />} />
          </Routes>
        </SocketProvider>
      </Router>
    </div>
  );
};

export default App;