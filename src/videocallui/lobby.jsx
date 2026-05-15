import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSocket } from "../socket";

const Lobby = () => {
  const [room, setRoom] = useState("");
  const socket = useSocket();
  const navigate = useNavigate();
  const handleSubmit = (e) => {
    e.preventDefault();
    socket.emit("join_room", { roomId: room });
    navigate("/videocall");
  };

  return (
    <form
      style={{
        display: "flex",
        justifyContent: "center",
        flexDirection: "column",
        alignItems: "center",
        gap: "1rem",
        marginTop: "5rem",
        
      }}
      onSubmit={handleSubmit}
    >
      <input
        type="text"
        placeholder="Room Name"
        value={room}
        required
        onChange={(e) => setRoom(e.target.value)}
      />
      <button type="submit">Join</button>
    </form>
  );
};

export default Lobby;
