import { useState, useEffect, useRef, use } from "react";
import { useSocket } from "../socket";
import { Device } from "mediasoup-client";
const VideoCall = () => {
  const localVideoRef = useRef(null);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState(new Map());
  const recvTransportRef = useRef(null);
  const [cancreateconsumer, setCanCreateConsumer] = useState(false);
  const sendTransportRef = useRef(null);
  const socket = useSocket();
  const device = new Device();
  const consumedProducersRef = useRef(new Set());
  const peerStreamsRef = useRef(new Map());
  // const [state, setState] = useState("");
  const getusermedia = async () => {
    try {
      const localstream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = localstream;
      }
      setLocalStream(localstream);
    } catch (err) {
      console.error("Error getting user media:", err);
    }
  };

  async function consume(producerId, peerId) {
    
    if (!recvTransportRef.current) {
      console.error("Receive transport not initialized yet");
      return null;
    }
    try {
      const data = await socket.emitWithAck("consume", {
        producerId,
        peerId,
        rtpCapabilities: device.recvRtpCapabilities,
      });
      if (!data) {
        console.error("No data received from consume request");
        return null;
      }
      const consumer = await recvTransportRef.current.consume({
        id: data.id,
        producerId: data.producerId,
        kind: data.kind,
        rtpParameters: data.rtpParameters,
      });

      return consumer;
    } catch (err) {
      console.error("Consume error:", err);
    }
  }

  function attachVideo(peerId, stream) {
    setRemoteStreams((prev) => {
      const updated = new Map(prev);

      updated.set(peerId, stream);

      return updated;
    });
  }
  // useEffect(() => {
  //   getusermedia();
  //   socket.emit("getRtpCapabilities");
  // }, []);
  // useEffect(async () => {
  //   try {
  //     if (sendTransport && localStream) {
  //       const videoproducer = await sendTransport.produce({
  //         track: localStream.getVideoTracks()[0],
  //       });
  //       const audioproducer = await sendTransport.produce({
  //         track: localStream.getAudioTracks()[0],
  //       });
  //       setVideoProducer(videoproducer);
  //       setAudioProducer(audioproducer);
  //       console.log(
  //         "Track produced successfully",
  //         localStream.getVideoTracks()[0],
  //         localStream.getAudioTracks()[0],
  //       );
  //       sendTransport.on("dtlsstatechange", (state) =>
  //         console.log("DTLS:", state),
  //       );
  //       sendTransport.on("icestatechange", (state) =>
  //         console.log("ICE:", state),
  //       );
  //       sendTransport.on("connect", ({ dtlsParameters }, callback, errback) => {
  //         socket.emit("connecttransport", { dtlsParameters }, (response) => {
  //           if (response?.error) {
  //             errback(response.error);
  //           } else {
  //             callback();
  //           }
  //         });
  //       });
  //       sendTransport.on(
  //         "produce",
  //         ({ kind, rtpParameters }, callback, errback) => {
  //           socket.emit("produce", { kind, rtpParameters }, (response) => {
  //             if (response?.error) {
  //               errback(response.error);
  //             } else {
  //               callback({ id: response.id });
  //             }
  //           });
  //         },
  //       );
  //     }
  //   } catch (err) {
  //     console.error("Error producing track:", err);
  //   }
  // }, [sendTransport, localStream]);

  useEffect(() => {
    const rtpCapabilitiesListener = async (rtpCapabilities) => {
      try {
        await device.load({ routerRtpCapabilities: rtpCapabilities });
        socket.emit("gettransportparams");
      } catch (err) {
        console.error("Error loading device:", err);
      }
    };
    const createtransport = async (transportparams) => {
      try {
        const sendTransport = device.createSendTransport({
          id: transportparams.id,
          iceParameters: transportparams.iceParameters,
          iceCandidates: transportparams.iceCandidates,
          dtlsParameters: transportparams.dtlsParameters,
        });
        console.log("Client ICE candidates:", transportparams.iceCandidates);
        sendTransportRef.current = sendTransport;

        sendTransportRef.current.on("dtlsstatechange", (state) =>
          console.log("DTLS:", state),
        );

        sendTransportRef.current.on("icestatechange", (state) =>
          console.log("ICE:", state),
        );

        sendTransportRef.current.on(
          "connect",
          ({ dtlsParameters }, callback, errback) => {
            socket.emit("connecttransport", { dtlsParameters }, (response) => {
              if (response?.error) {
                errback(response.error);
              } else {
                console.log("DTLS parameters sent successfully");
                callback();
              }
            });
            console.log("Connect event triggered with DTLS parameters:");
          },
        );
        //  setState(sendTransport.connectionState);
        sendTransportRef.current.on(
          "produce",
          ({ kind, rtpParameters }, callback, errback) => {
            socket.emit("produce", { kind, rtpParameters }, (response) => {
              if (response?.error) {
                errback(response.error);
              } else {
                console.log("Produce parameters sent successfully");
                callback({ id: response.id });
              }
            });
            console.log("Produce event triggered with parameters:");
          },
        );

        console.log("Send Transport created:", sendTransport);
      } catch (err) {
        console.error("Error creating transport:", err);
      }
    };
    socket.on("rtpCapabilities", rtpCapabilitiesListener);
    socket.on("transportparams", createtransport);
    return () => {
      socket.off("rtpCapabilities", rtpCapabilitiesListener);
      socket.off("transportparams", createtransport);
    };
  }, [socket]);

  // useEffect(() => {
  //   if (!sendTransportRef.current) return;
  //   console.log("Setting up transport event listeners...");
  //   sendTransportRef.current.on("dtlsstatechange", (state) => console.log("DTLS:", state));

  //   sendTransportRef.current.on("icestatechange", (state) => console.log("ICE:", state));

  //   sendTransportRef.current.on("connect", ({ dtlsParameters }, callback, errback) => {
  //     socket.emit("connecttransport", { dtlsParameters }, (response) => {
  //       if (response?.error) {
  //         errback(response.error);
  //       } else {
  //         console.log("DTLS parameters sent successfully");
  //         callback();
  //       }
  //     });
  //     console.log("Connect event triggered with DTLS parameters:");
  //   });
  //   //  setState(sendTransport.connectionState);
  //   sendTransportRef.current.on(
  //     "produce",
  //     ({ kind, rtpParameters }, callback, errback) => {
  //       socket.emit("produce", { kind, rtpParameters }, (response) => {
  //         if (response?.error) {
  //           errback(response.error);
  //         } else {
  //           console.log("Produce parameters sent successfully");
  //           callback({ id: response.id });
  //         }
  //       });
  //       console.log("Produce event triggered with parameters:");
  //     },
  //   );
  //   //  setState(sendTransport.connectionState);
  // }, [sendTransportRef]);

  useEffect(() => {
    const startProducing = async () => {
      if (sendTransportRef.current && localStream) {
        console.log("Starting to produce tracks...");
        await sendTransportRef.current.produce({
          track: localStream.getAudioTracks()[0],
        });
        //  setState(sendTransport.connectionState);
        console.log(
          "Transport state now:",
          sendTransportRef.current.connectionState,
        );
        console.log("Audio track produced successfully:");
        await sendTransportRef.current.produce({
          track: localStream.getVideoTracks()[0],
        });
        //  setState(sendTransport.connectionState);
        console.log("Video track produced successfully:");
        setCanCreateConsumer(true);
      }
    };
    startProducing();
  }, [localStream]);
  useEffect(() => {
    if (cancreateconsumer) {
      socket.emit("create_consumer_transport");
    }
  }, [cancreateconsumer]);
  useEffect(() => {
    const consumerTransportListener = async (transportparams) => {
      try {
        const consumerTransport = device.createRecvTransport({
          id: transportparams.id,
          iceParameters: transportparams.iceParameters,
          iceCandidates: transportparams.iceCandidates,
          dtlsParameters: transportparams.dtlsParameters,
        });
        recvTransportRef.current = consumerTransport;
        console.log("Receive Transport created:");

        recvTransportRef.current.on("dtlsstatechange", (state) =>
          console.log("DTLS:", state),
        );
        recvTransportRef.current.on("icestatechange", (state) =>
          console.log("ICE:", state),
        );
        recvTransportRef.current.on(
          "connect",
          ({ dtlsParameters }, callback, errback) => {
            socket.emit(
              "connectconsumertransport",
              { dtlsParameters },
              (response) => {
                if (response?.error) {
                  errback(response.error);
                } else {
                  console.log("Consumer DTLS parameters sent successfully");
                  callback();
                }
              },
            );
            console.log(
              "Consumer connect event triggered with DTLS parameters:",
            );
          },
        );
        socket.emit("send_producer_list");
        console.log("Requested producers list from server");
      } catch (err) {
        console.error("Error creating receive transport:", err);
      }
    };
    const producerListListener = async (peers) => {
      if (!recvTransportRef.current) {
        console.warn(
          "Cannot consume producers yet, consumer transport not ready",
        );
        return;
      }
      for (const peer of peers) {
        if (!peerStreamsRef.current.has(peer.peerId)) {
          peerStreamsRef.current.set(peer.peerId, new MediaStream());
        }
        const stream = peerStreamsRef.current.get(peer.peerId);
        for (const producer of peer.producers) {
          try {
            if (consumedProducersRef.current.has(producer.producerId)) {
              console.log(
                `Already consuming producer ${producer.producerId} from peer ${peer.peerId}, skipping...`,
              );
              continue;
            }
            consumedProducersRef.current.add(producer.producerId);
            const consumer = await consume(producer.producerId, peer.peerId);
            
            await socket.emitWithAck("resume_consumer", {
              consumerId: consumer.id,
            });
            stream.addTrack(consumer.track);
          } catch (err) {
            consumedProducersRef.current.delete(producer.producerId);
            console.error(
              `Error consuming producer ${producer.producerId} from peer ${peer.peerId}:`,
              err,
            );
          }
        }
        attachVideo(peer.peerId, stream);
      }
    };
    const newProducerListener = async ({ producerId, peerId }) => {
      if (!recvTransportRef.current) {
        console.warn(
          "Cannot consume new producer yet, consumer transport not ready",
        );
        return;
      }
      if (consumedProducersRef.current.has(producerId)) {
        console.log(
          `Already consuming producer ${producerId} from peer ${peerId}, skipping...`,
        );
        return;
      }
      try {
        if (!peerStreamsRef.current.has(peerId)) {
          peerStreamsRef.current.set(peerId, new MediaStream());
        }
        consumedProducersRef.current.add(producerId);
        const stream = peerStreamsRef.current.get(peerId);
        const consumer = await consume(producerId, peerId);
        await socket.emitWithAck("resume_consumer", {
          consumerId: consumer.id,
        });
        stream.addTrack(consumer.track);
        
        attachVideo(peerId, stream);
      } catch (err) {
        consumedProducersRef.current.delete(producerId);
        console.error(
          `Error consuming new producer ${producerId} from peer ${peerId}:`,
          err,
        );
      }
    };

    socket.on("producer_list", producerListListener);
    socket.on("newProducer", newProducerListener);
    socket.on("consumer_transportparams", consumerTransportListener);
    return () => {
      socket.off("consumer_transportparams", consumerTransportListener);
      socket.off("producer_list", producerListListener);
      socket.off("newProducer", newProducerListener);
    };
  }, [socket]);

  // useEffect(() => {
  //   if (!recvTransportRef.current) return;
  //   console.log("Setting up receive transport event listeners...");

  //   recvTransportRef.current.on("dtlsstatechange", (state) => console.log("DTLS:", state));
  //   recvTransportRef.current.on("icestatechange", (state) => console.log("ICE:", state));
  //   recvTransportRef.current.on("connect", ({ dtlsParameters }, callback, errback) => {
  //     socket.emit(
  //       "connectconsumertransport",
  //       { dtlsParameters },
  //       (response) => {
  //         if (response?.error) {
  //           errback(response.error);
  //         } else {
  //           console.log("Consumer DTLS parameters sent successfully");
  //           callback();
  //         }
  //       },
  //     );
  //     console.log("Consumer connect event triggered with DTLS parameters:");

  //   }
  // );
  // socket.emit("send_producer_list");
  // console.log("Requested producers list from server");
  // }, [recvTransportRef]);

  useEffect(() => {
    getusermedia();
    socket.emit("getRtpCapabilities");
  }, []);
  return (
    <>
      <h1>Video Call Page</h1>
      <h2>Local Stream</h2>
      <video
        ref={localVideoRef}
        autoPlay
        muted
        playsInline
        style={{ width: "300px", height: "300px" }}
      />
      <h2>Remote Stream</h2>
      {Array.from(remoteStreams.entries()).map(([peerId, stream]) => (
        <video
          key={peerId}
          autoPlay
          playsInline
          ref={(video) => {
            if (video) video.srcObject = stream;
          }}
          style={{ width: "300px" }}
        />
      ))}
    </>
  );
};
export default VideoCall;
