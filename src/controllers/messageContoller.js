export const createMessage = async(req, res) => {

    try {

        const userId = req.user.id
        const {conversationId, text, image  } = req.body
        if (!conversationId) {
            return res.status(400).json({
                message: "conversationId is required"
            })
        }

        if (!text && !image) {
            return res.status(400).json({
                message: "Either text or image is required"
            })
        }

        const message = await prisma.message.create({
            data: {
                sendersId: userId,
                text,
                image
            },

            select: {
                id: true,
                sendersId: true,
                text: true,
                image: true,
                sentAt: true,
                isRead: true,
            }

        })

        res.status(201).json({
            message: "Message sent succesfully", 
            data: message
        });

    } catch(err){
        res.status(500).json({
            message: "Failed to send message"
        })

    }
}