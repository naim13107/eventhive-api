import app from "./app";
import { initDB} from "./config/db";
import config from "./config/env";

const main = async () => {
    try{
        await initDB()
        app.listen(config.PORT,()=>{
         console.log(`Server running on port ${config.PORT}`)
        });
    }catch(error){
        console.log("Failed to start server : " , error) ;
    }
}

main();