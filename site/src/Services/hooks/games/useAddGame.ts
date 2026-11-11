import { useState } from "react";
import { useQueryClient } from "react-query";
import { GameSearchResult, GameStatus } from "../../../Types/types";

const TOKEN_KEY = "dashboard_token";

export const useAddGame = () => {
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const addGame = async (game: GameSearchResult, status: GameStatus, rating?: number, opinion?: string) => {
    setIsLoading(true);
    setError(null);
    setSuccess(false);

    const token = sessionStorage.getItem(TOKEN_KEY);

    try {
      const res = await fetch(
        `${process.env.REACT_APP_API_BASE_URL}/videogames/save`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            gameId: game.gameId,
            title: game.title,
            developer: game.developer,
            image: game.thumbnail ?? "",
            status,
            ...(rating !== undefined && { rating }),
            ...(opinion && { opinion }),
          }),
        }
      );
      if (!res.ok) {
        setError("Failed to save game");
      } else {
        setSuccess(true);
        queryClient.invalidateQueries("currentGame");
        queryClient.invalidateQueries("Hobbies");
      }
    } catch {
      setError("Connection error");
    } finally {
      setIsLoading(false);
    }
  };

  return { addGame, isLoading, error, success };
};
