import { Router, type IRouter } from "express";
import healthRouter from "./health";
import dhikrRouter from "./dhikr";

const router: IRouter = Router();

router.use(healthRouter);
router.use(dhikrRouter);

export default router;
