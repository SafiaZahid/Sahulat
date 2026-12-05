const router = require('express').Router();
const { CommunityRequest } = require('../models');
const { protect, requireRole } = require('../middleware/auth');
const wrap = require('../utils/wrap');

router.use(protect);
router.post('/', requireRole('customer'), wrap(async (req,res)=>{
 const {kind,area,details}=req.body;
 if(!['ElderCare','HealthAccess','LearnTogether','CommunityHelp'].includes(kind)) return res.status(400).json({message:'Invalid support category'});
 if(typeof area!=='string'||!area.trim()||typeof details!=='string'||details.trim().length<8) return res.status(400).json({message:'Area and a short description are required'});
 const item=await CommunityRequest.create({customer:req.user._id,kind,area:area.trim().slice(0,120),details:details.trim().slice(0,800)});
 res.status(201).json({request:item});
}));
router.get('/', requireRole('admin'), wrap(async(_req,res)=>{
 const requests=await CommunityRequest.find().sort('-createdAt').limit(300).populate('customer','name email phone');
 res.json({requests});
}));
router.patch('/:id/status',requireRole('admin'),wrap(async(req,res)=>{
 const allowed=['Submitted','Under review','Matched','Resolved','Unable to assist'];
 if(!allowed.includes(req.body.status))return res.status(400).json({message:'Invalid status'});
 const item=await CommunityRequest.findByIdAndUpdate(req.params.id,{status:req.body.status,adminNote:String(req.body.adminNote||'').slice(0,500)},{new:true});
 if(!item)return res.status(404).json({message:'Request not found'});
 res.json({request:item});
}));
module.exports=router;
