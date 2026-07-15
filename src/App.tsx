import { ArcadeRunner } from "@/components/organisms/ArcadeRunner";
import { useDinoGame } from "@/hooks/useDinoGame";

const App = () => {
    const game = useDinoGame();
    return <ArcadeRunner {...game} />;
};

export default App;
