import express from 'express'
import { getAllDreams, getDreamById } from '../controllers/getDreams.js'
import { createDream, updateDream, deleteDream } from '../controllers/manageDreams.js'
import { validateId } from '../middleware/validateId.js'
import { validateDream } from '../middleware/validateDream.js'

const router = express.Router()

router.get('/', getAllDreams)
router.get('/:id', validateId, getDreamById)
router.post('/', validateDream, createDream)
router.put('/:id', validateId, validateDream, updateDream)
router.delete('/:id', validateId, deleteDream)

export default router
