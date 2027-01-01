import prisma from "../lib/prisma.js"

const conversationSelect = {
    id: true,
    type: true,
    title: true,
    createdAt: true,

    participants: {
        select: {
            id: true,
            userId: true,
            role: true,
            user: {
                select: {
                    id: true,
                    username: true
                }
            }
        }
    },

    messages: {
        orderBy: {
            createdAt: "desc"
        },
        take: 30,
        select: {
            id: true,
            senderId: true,
            conversationId: true,
            text: true,
            imageUrl: true,
            createdAt: true,

            sender: {
                select: {
                    id: true,
                    username: true
                }
            }
        }
    }


} 

export const createMessage = async(req, res) => {

    try {

        const userId = req.userId 

        const {conversationId, text, imageUrl  } = req.body

        const participant = await prisma.conversationParticipant.findUnique({
            where: {
                conversationId_userId: {
                    conversationId,
                    userId
                }
            }
        });

        if (!participant) {
            return res.status(403).json({
                message: "You are not a participant of this conversation"
            })
        }

        if (!conversationId) {
            return res.status(400).json({
                message: "conversationId is required"
            })
        }

        if (!text && !imageUrl) {
            return res.status(400).json({
                message: "Either text or image is required"
            })
        }

        const message = await prisma.message.create({
            data: {
                senderId: userId,
                conversationId,
                text,
                imageUrl,
            },

            select: {
                id: true,
                senderId: true,
                conversationId: true,
                text: true,
                imageUrl: true,
                createdAt: true,
            }

        });

        await prisma.conversation.update({
            where: {
                id: conversationId
            },
            data: {
                updatedAt: new Date()
            }
        });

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

export const updateMessage = async(req, res) => {

    try {
        const conversationId = Number(req.params.conversationId)
        const messageId = Number(req.params.messageId)
        const userId = req.userId 
        const {text, imageUrl} = req.body

        if(!Number.isInteger(conversationId) || !Number.isInteger(messageId)) {
            return res.status(400).json({
                message: "Invalid conversationId or messageId"
            })
        }

        if (!text && !imageUrl) {
            return res.status(400).json({
                message: "Either text or image is required"
            })
        }

        const conversation = await prisma.conversation.findUnique({
            where: {
                id: conversationId
            }
        })

        if (!conversation) {
            return res.status(404).json({
                message: "Conversation not found"
            })
        }

        const message = await prisma.message.findUnique({
            where: {
                id: messageId
            }
        })

        if (!message) {
            return res.status(404).json({
                message: "Message not found"
            })
        }

        if (message.senderId !== userId) {
            return res.status(403).json({
                message: "You are not authorized to update this message"
            })
        }

        if (message.conversationId !== conversationId) {
            return res.status(400).json({
                message: "Message does not belong to this conversation"
            })
        }

        const updatedMessage = await prisma.message.update({
            where: {
                id: messageId
            },
            data: {
                text,
                imageUrl,
                isEdited: true,
                editedAt: new Date()
            }
        })
        await prisma.conversation.update({
            where: {
                id: conversationId  
            },
            data: {
                updatedAt: new Date()
            }
        })

        res.status(200).json({
            message: "Message updated successfully",
            data: updatedMessage
        })
    } catch (err) {
        res.status(500).json({
            message: "Failed to update message"
        })
    }
}


export const createDirectConversation = async(req, res) => {

    try {

        const userId = req.userId
        const {recipientId} = req.body

        if (!recipientId) {
            return res.status(400).json({
                message: "recipientId is required"
            })
        }

        if (recipientId === userId) {
            return res.status(400).json({
                message: "You cannot create a conversation with yourself"
            })
        }

        if(!Number.isInteger(recipientId) || recipientId <= 0) {
            return res.status(400).json({
                message: "Invalid recipientId"
            })
        }

        const directKey = [userId, recipientId].sort((a,b) => a - b).join("-")

        const existingConversation = await prisma.conversation.findUnique({
            where: {
                directKey
            }
        })

        if (existingConversation) {
            return res.status(200).json({
                message: "Conversation already exists",
                conversation: existingConversation
            })
        }

        const conversation = await prisma.conversation.create({
            data: {
                directKey,
                type: "DIRECT",
                participants: {
                    create: [
                        {userId},
                        {userId: recipientId}
                    ]
                }
            }
        })

        res.status(201).json({
            message: "Conversation created successfully",
            conversation
        })
    } catch (err) {

        if (err.code === "P2002") {
            const directKey = [req.userId, req.body.recipientId].sort((a,b) => a - b).join("-")
            const existingConversation = await prisma.conversation.findUnique({
                where: {
                    directKey
                },
                select: conversationSelect
            })

            if (existingConversation) {
                return res.status(200).json({
                    message: "Conversation already exists",
                    conversation: existingConversation
                })
            }

            console.error("Error creating conversation: ", err)
        }

        res.status(500).json({
            message: "Failed to create conversation"
        })
    }
}

export const createGroupConversation = async(req, res) => {
    try {
        const userId = req.userId
        const {title, imageUrl, participantIds} = req.body

        if (!title) {
            return res.status(400).json({
                message: "title is required"
            })
        }

        if (!participantIds || !Array.isArray(participantIds) || participantIds.length === 0) {
            return res.status(400).json({
                message: "participantIds is required and should be a non-empty array"
            })
        }

        if (participantIds.includes(userId)) {
            return res.status(400).json({
                message: "You cannot add yourself as a participant"
            })
        }

        const participants = await prisma.user.findMany({
            where: {
                id: {
                    in: participantIds
                }
            },
            select: {
                id: true
            }
        })

        if(users.length !== participantIds.length) {
            return res.status(400).json({
                message: "Some participantIds are invalid"
            })
        }
        
        const conversation = await prisma.conversation.create({
            data: {
                type: "GROUP",
                title,
                imageUrl,
                participants: {
                    create: [
                        {
                            userId,
                            role: "ADMIN"
                        },
                        ...participantIds.map(id => ({
                            userId: id,
                            role: "MEMBER"
                        }))
                    ]
                }

            },

            select: {
                id: true,
                type: true,
                title: true,
                imageUrl: true,
                createdAt: true,

                participants: {
                    select: {
                        userId: true,
                        role: true,
                        user: {
                            select: {
                                id: true,
                                username: true,
                                profilePic: true
                            }
                        }
                    }
                }   
            }

        })

    } catch(err) {
        res.status(500).json({
            message: "Failed to create group conversation"
        })
    }
}

export const addGroupParticipant = async(req, res) => {
    try{
        const userId = req.userId
       const {conversationId} = req.params
       const {participantIds} = req.body

       if(!conversationId || !participantIds || !Array.isArray(participantIds) || participantIds.length === 0) {
        return res.status(400).json({
            message: "conversationId and participantId are required"
        })
       }

       const conversation = await prisma.conversation.findUnique({
        where: {
            id: Number(conversationId)
        },
        select: {
            id: true,
            type: true,
            participants: {
                where: {
                    userId
                },
                select: {
                    role: true
                }
            }
        }
       })

       if(!conversation) {
        return res.status(404).json({
            message: "Conversation not found"
        })
       }

       if(conversation.type !== "GROUP") {
        return res.status(400).json({
            message: "Cannot add participants to a direct conversation"
        })
       }

       const userParticipant = conversation.participants.find(p => p.userId === userId)

       if(!userParticipant || userParticipant.role !== "ADMIN") {
        return res.status(403).json({
            message: "You are not authorized to add participants to this conversation"
        })
       }

      if (!participantIds.every(id => Number.isInteger(id) && id > 0)) {
        return res.status(400).json({
            message: "Invalid participantIds"
        })
      }

    const existingParticipants = await prisma.conversationParticipant.findMany({
        where: {
            conversationId,
            userId: {
                in: memberIds
            }
        },
        select: {
            userId: true
        }
    });

    if (existingParticipants.length > 0) {
        const existingParticipantIds = existingParticipants.map(p => p.userId);
        return res.status(400).json({
            message: "Some participants are already in the conversation",
            existingParticipantIds
        }); 
    }

    const addedParticipants = await prisma.conversationParticipant.createMany({
        data: participantIds.map(id => ({
            conversationId: Number(conversationId),
            userId: id,
            role: "MEMBER"
        }))
    });

    const participants = await prisma.conversationParticipant.findMany({
        where: {
            conversationId: Number(conversationId),
            userId: {
                in: participantIds
            }
        },
        select: {
            userId: true,
            role: true,
            user: {
                select: {
                    id: true,
                    username: true,
                    profilePic: true
                }
            }
        }
    });

    res.status(200).json({
        message: "Participants added successfully",
        addedCount: addedParticipants.count,
        participants
    });

    } catch (err) {
        console.error("Error adding participants: ", err)
        res.status(500).json({
            message: "Failed to add participants"
        })
    }
}
