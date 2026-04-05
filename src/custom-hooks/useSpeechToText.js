import { useRef, useState } from "react";

export function useSpeechToText() {
    const [transcript, setTranscript] = useState("");
    const [listening , setListening] = useState(false);

    const recognitionRef = useRef(null);

    const startListening = () => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            alert("Your browser does not support Speech Recognition.");
            return;
        }

        if (recognitionRef.current) {
            recognitionRef.current.stop();
        }

        const recognition = new SpeechRecognition();
        recognition.lang = "en-US";
        recognition.interimResults = true;
        recognition.continuous = true;

        recognition.onstart = () => {
            setListening(true);
        }

        recognition.onresult = (event) => {
            let fullText = "";
            for (let i = 0; i < event.results.length; i += 1) {
                fullText += event.results[i][0].transcript + " ";
            }
            setTranscript(fullText.trim());
        };

        recognition.onerror =(event) => {
            console.error("Speech Recognition Error:", event.error);
            setListening(false);
        };

        recognition.onend = () => {
            setListening(false);
        };

        recognition.start();
        recognitionRef.current = recognition;
    };

    const stopListening = () => {
        if (recognitionRef.current) {
            recognitionRef.current.stop();
        }
        setListening(false);
    };

    return { transcript, listening, startListening, stopListening, setTranscript };
}