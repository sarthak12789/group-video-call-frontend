import io from "socket.io-client";
import { createContext ,useContext} from "react";
const socketcontext = createContext();


const socketprovider = ({children}) => {
    const socket = io("http://localhost:8000");
    return (
<socketcontext.Provider value={socket}>
  {children}
</socketcontext.Provider>
    )
}
export const useSocket = () => {
    return useContext(socketcontext);
}
export default socketprovider;