// ✅ استدعاء المكتبات
const express = require("express");
const {
    Client,
    GatewayIntentBits,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    ChannelType,
    PermissionsBitField,
    Events
} = require('discord.js');
require("dotenv").config();

// ✅ ويب سيرفر عشان Replit ما يوقف البوت
const server = express();
server.all("/", (req, res) => res.send("✅ Bot is alive!"));
server.listen(3000, () => console.log("🌐 Web server running"));

// ✅ إعداد البوت
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
    ]
});

// إعدادات البوت
const botSettings = {
    applicationChannel: null,
    ticketChannel: null,
    ticketCategory: null
};

// تخزين التكتات النشطة
const activeTickets = new Map();

// عند تشغيل البوت
client.once(Events.ClientReady, () => {
    console.log(`✅ ${client.user.tag} جاهز للعمل!`);
    registerCommands();
});

// ✅ تسجيل الأوامر
async function registerCommands() {
    const commands = [
        {
            name: 'لوحة_التحكم',
            description: 'فتح لوحة تحكم البوت'
        },
        {
            name: 'تعيين_روم_الطلبات',
            description: 'تعيين الروم الذي تصل إليه طلبات التقديم',
            options: [
                {
                    name: 'channel',
                    type: 7,
                    description: 'اختر الروم',
                    required: true
                }
            ]
        },
        {
            name: 'تعيين_روم_التكتات',
            description: 'تعيين الروم الذي تضيف فيه أزرار التكتات',
            options: [
                {
                    name: 'channel',
                    type: 7,
                    description: 'اختر الروم',
                    required: true
                }
            ]
        }
    ];

    try {
        await client.application.commands.set(commands);
        console.log('✅ تم تسجيل الأوامر بنجاح');
    } catch (error) {
        console.error('❌ خطأ في تسجيل الأوامر:', error);
    }
}

// معالجة الأوامر
client.on(Events.InteractionCreate, async interaction => {
    if (interaction.isChatInputCommand()) {
        switch (interaction.commandName) {
            case 'لوحة_التحكم':
                await showControlPanel(interaction);
                break;
            case 'تعيين_روم_الطلبات':
                await setApplicationChannel(interaction);
                break;
            case 'تعيين_روم_التكتات':
                await setTicketChannel(interaction);
                break;
        }
    }

    if (interaction.isButton()) {
        console.log(`🔘 تم النقر على: ${interaction.customId}`);

        switch (interaction.customId) {
            case 'add_ticket_button':
                await addTicketButtonToChannel(interaction);
                break;
            case 'add_application_button':
                await addApplicationButtonToChannel(interaction);
                break;
            case 'add_app_channel_button':
                await addApplicationChannelButton(interaction);
                break;
            case 'open_ticket':
                await handleOpenTicket(interaction);
                break;
            case 'start_application':
                await showApplicationModal(interaction);
                break;
            case 'accept_application':
                await handleApplicationReview(interaction, 'accept');
                break;
            case 'reject_application':
                await handleApplicationReview(interaction, 'reject');
                break;
            case 'close_ticket':
                await closeTicket(interaction);
                break;
            case 'delete_ticket':
                await deleteTicket(interaction);
                break;
        }
    }

    if (interaction.isModalSubmit()) {
        switch (interaction.customId) {
            case 'application_form':
                await handleApplicationSubmit(interaction);
                break;
        }
    }
});

// عرض لوحة التحكم الرئيسية
async function showControlPanel(interaction) {
    if (!interaction.memberPermissions.has(PermissionsBitField.Flags.Administrator)) {
        return interaction.reply({ content: '❌ تحتاج صلاحية الأدمن.', ephemeral: true });
    }

    const appChannel = botSettings.applicationChannel ? `<#${botSettings.applicationChannel}>` : '❌ غير محدد';
    const ticketChannel = botSettings.ticketChannel ? `<#${botSettings.ticketChannel}>` : '❌ غير محدد';

    const embed = new EmbedBuilder()
        .setColor(0x0099FF)
        .setTitle('🎛️ لوحة تحكم البوت المتكامل')
        .setDescription('إدارة نظام التكتات والتقديم')
        .addFields(
            { name: '📁 روم الطلبات', value: appChannel, inline: true },
            { name: '🎫 روم التكتات', value: ticketChannel, inline: true },
            { name: '📊 التكتات النشطة', value: `${activeTickets.size}`, inline: true }
        );

    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('add_ticket_button')
                .setLabel('🎫 إضافة زر التكت')
                .setStyle(ButtonStyle.Primary),
            new ButtonBuilder()
                .setCustomId('add_application_button')
                .setLabel('📝 إضافة زر التقديم')
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId('add_app_channel_button')
                .setLabel('📁 إضافة روم الطلبات')
                .setStyle(ButtonStyle.Success)
        );

    await interaction.reply({ embeds: [embed], components: [row], ephemeral: true });
}

// إضافة زر فتح التكت إلى الروم
async function addTicketButtonToChannel(interaction) {
    if (!interaction.memberPermissions.has(PermissionsBitField.Flags.Administrator)) {
        return interaction.reply({ content: '❌ تحتاج صلاحية الأدمن.', ephemeral: true });
    }

    const embed = new EmbedBuilder()
        .setColor(0x0099FF)
        .setTitle('🎫 نظام التكتات')
        .setDescription('اضغط على الزر أدناه لفتح تكت جديد للتقديم على الإدارة');

    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('open_ticket')
                .setLabel('فتح تكت جديد')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('🎫')
        );

    await interaction.channel.send({ embeds: [embed], components: [row] });

    await interaction.reply({ 
        content: '✅ تم إضافة زر فتح التكت إلى هذا الروم!',
        ephemeral: true 
    });
}

// إضافة زر التقديم إلى الروم
async function addApplicationButtonToChannel(interaction) {
    if (!interaction.memberPermissions.has(PermissionsBitField.Flags.Administrator)) {
        return interaction.reply({ content: '❌ تحتاج صلاحية الأدمن.', ephemeral: true });
    }

    const embed = new EmbedBuilder()
        .setColor(0x0099FF)
        .setTitle('📋 نظام التقديم للإدارة')
        .setDescription('اضغط على الزر أدناه لبدء عملية التقديم')
        .addFields(
            { name: '📋 المتطلبات', value: '• العمر 16+ سنة\n• خبرة في الإدارة\n• توفر ساعات مناسبة' }
        );

    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('start_application')
                .setLabel('بدء التقديم')
                .setStyle(ButtonStyle.Success)
                .setEmoji('📝')
        );

    await interaction.channel.send({ embeds: [embed], components: [row] });

    await interaction.reply({ 
        content: '✅ تم إضافة زر التقديم إلى هذا الروم!',
        ephemeral: true 
    });
}

// إضافة زر لتعيين روم الطلبات
async function addApplicationChannelButton(interaction) {
    if (!interaction.memberPermissions.has(PermissionsBitField.Flags.Administrator)) {
        return interaction.reply({ content: '❌ تحتاج صلاحية الأدمن.', ephemeral: true });
    }

    const embed = new EmbedBuilder()
        .setColor(0x0099FF)
        .setTitle('📁 تعيين روم الطلبات')
        .setDescription('استخدم الأمر `/تعيين_روم_الطلبات` لتعيين الروم الذي ستصل إليه طلبات التقديم')
        .addFields(
            { name: '💡 كيف يعمل', value: '1. استخدم الأمر أدناه\n2. اختر الروم المطلوب\n3. سيتم إرسال جميع الطلبات تلقائياً لهذا الروم' }
        );

    await interaction.channel.send({ embeds: [embed] });

    await interaction.reply({ 
        content: '✅ تم إضافة شرح تعيين روم الطلبات!',
        ephemeral: true 
    });
}

// فتح تكت جديد
async function handleOpenTicket(interaction) {
    try {
        const guild = interaction.guild;
        const user = interaction.user;

        // إنشاء التكت
        const ticketChannel = await guild.channels.create({
            name: `تكت-${user.username}`,
            type: ChannelType.GuildText,
            permissionOverwrites: [
                {
                    id: guild.id,
                    deny: [PermissionsBitField.Flags.ViewChannel]
                },
                {
                    id: user.id,
                    allow: [
                        PermissionsBitField.Flags.ViewChannel,
                        PermissionsBitField.Flags.SendMessages,
                        PermissionsBitField.Flags.ReadMessageHistory
                    ]
                },
                {
                    id: client.user.id,
                    allow: [
                        PermissionsBitField.Flags.ViewChannel,
                        PermissionsBitField.Flags.SendMessages,
                        PermissionsBitField.Flags.ManageChannels
                    ]
                }
            ]
        });

        // حفظ معلومات التكت
        activeTickets.set(ticketChannel.id, {
            userId: user.id,
            userName: user.tag,
            createdAt: new Date()
        });

        // إرسال رسالة الترحيب في التكت مع الأزرار فقط
        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('start_application')
                    .setLabel('🚀 بدء التقديم')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('📝'),
                new ButtonBuilder()
                    .setCustomId('close_ticket')
                    .setLabel('🔒 غلق التكت')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId('delete_ticket')
                    .setLabel('🗑️ حذف التكت')
                    .setStyle(ButtonStyle.Danger)
            );

        await ticketChannel.send({ 
            content: `🎫 **مرحباً ${user}!**\n\nاستخدم الأزرار أدناه للتحكم بالتكت:`,
            components: [row] 
        });

        await interaction.reply({ 
            content: `✅ تم فتح تكت جديد: ${ticketChannel}`,
            ephemeral: true 
        });

    } catch (error) {
        console.error('❌ خطأ في فتح التكت:', error);
        await interaction.reply({ 
            content: '❌ حدث خطأ في فتح التكت.',
            ephemeral: true 
        });
    }
}

// عرض نموذج التقديم
async function showApplicationModal(interaction) {
    const modal = new ModalBuilder()
        .setCustomId('application_form')
        .setTitle('📝 استمارة التقديم للإدارة');

    const nameInput = new TextInputBuilder()
        .setCustomId('name_age')
        .setLabel('الاسم الكامل والعمر')
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setPlaceholder('أدخل اسمك الكامل وعمرك');

    const experienceInput = new TextInputBuilder()
        .setCustomId('experience')
        .setLabel('الخبرات السابقة في الإدارة')
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true)
        .setPlaceholder('صِف خبراتك السابقة في الإدارة أو القيادة');

    const reasonInput = new TextInputBuilder()
        .setCustomId('reason')
        .setLabel('لماذا تريد الانضمام للإدارة؟')
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true)
        .setPlaceholder('اشرح أسباب رغبتك في الانضمام للفريق الإداري');

    const skillsInput = new TextInputBuilder()
        .setCustomId('skills')
        .setLabel('المهارات التي تمتلكها')
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true)
        .setPlaceholder('اذكر المهارات التي تمتلكها وتناسب العمل الإداري');

    const timeInput = new TextInputBuilder()
        .setCustomId('time')
        .setLabel('الوقت المتاح يومياً')
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setPlaceholder('كم ساعة يمكنك تخصيصها يومياً؟');

    const firstActionRow = new ActionRowBuilder().addComponents(nameInput);
    const secondActionRow = new ActionRowBuilder().addComponents(experienceInput);
    const thirdActionRow = new ActionRowBuilder().addComponents(reasonInput);
    const fourthActionRow = new ActionRowBuilder().addComponents(skillsInput);
    const fifthActionRow = new ActionRowBuilder().addComponents(timeInput);

    modal.addComponents(firstActionRow, secondActionRow, thirdActionRow, fourthActionRow, fifthActionRow);
    await interaction.showModal(modal);
}

// معالجة تقديم الطلب
async function handleApplicationSubmit(interaction) {
    const nameAge = interaction.fields.getTextInputValue('name_age');
    const experience = interaction.fields.getTextInputValue('experience');
    const reason = interaction.fields.getTextInputValue('reason');
    const skills = interaction.fields.getTextInputValue('skills');
    const time = interaction.fields.getTextInputValue('time');

    const applicationId = Date.now().toString();

    const applicationEmbed = new EmbedBuilder()
        .setColor(0x00FF00)
        .setTitle('📩 طلب تقديم جديد للإدارة')
        .setDescription(`تم تقديم طلب جديد من قبل ${interaction.user}`)
        .addFields(
            { name: '👤 مقدم الطلب', value: interaction.user.tag, inline: true },
            { name: '🆔 معرف الطلب', value: applicationId, inline: true },
            { name: '👤 الاسم والعمر', value: nameAge, inline: true },
            { name: '⏰ الوقت المتاح', value: time, inline: true },
            { name: '💼 الخبرات', value: experience.substring(0, 150) + (experience.length > 150 ? '...' : ''), inline: false },
            { name: '🎯 سبب التقديم', value: reason.substring(0, 150) + (reason.length > 150 ? '...' : ''), inline: false },
            { name: '🔧 المهارات', value: skills.substring(0, 150) + (skills.length > 150 ? '...' : ''), inline: false }
        )
        .setFooter({ text: `معرف المستخدم: ${interaction.user.id}` });

    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('accept_application')
                .setLabel('✅ قبول')
                .setStyle(ButtonStyle.Success),
            new ButtonBuilder()
                .setCustomId('reject_application')
                .setLabel('❌ رفض')
                .setStyle(ButtonStyle.Danger)
        );

    // إرسال إلى روم الطلبات إذا كان معيناً
    let targetChannel = interaction.channel;
    if (botSettings.applicationChannel) {
        const channel = client.channels.cache.get(botSettings.applicationChannel);
        if (channel) targetChannel = channel;
    }

    await targetChannel.send({ embeds: [applicationEmbed], components: [row] });

    await interaction.reply({
        content: '✅ تم تقديم طلبك بنجاح! سيتم الرد عليك قريباً.',
        ephemeral: true
    });
}

// غلق التكت
async function closeTicket(interaction) {
    const ticketInfo = activeTickets.get(interaction.channel.id);

    if (!ticketInfo) {
        return interaction.reply({ content: '❌ هذا ليس تكتاً صالحاً.', ephemeral: true });
    }

    // التحقق من الصلاحية إذا كان المستخدم ليس مالك التكت
    if (interaction.user.id !== ticketInfo.userId && 
        !interaction.memberPermissions.has(PermissionsBitField.Flags.Administrator)) {
        return interaction.reply({ content: '❌只有 تكت Owner أو الأدمن يمكنهم إغلاق التكت.', ephemeral: true });
    }

    try {
        await interaction.channel.permissionOverwrites.edit(interaction.guild.id, {
            ViewChannel: false
        });

        await interaction.reply({ 
            content: '🔒 تم إغلاق التكت. يمكن للأدمنين فقط رؤيته الآن.',
            ephemeral: false 
        });

        // تحديث الأزرار بعد الإغلاق
        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('delete_ticket')
                    .setLabel('🗑️ حذف التكت')
                    .setStyle(ButtonStyle.Danger)
            );

        await interaction.message.edit({ components: [row] });

    } catch (error) {
        console.error('❌ خطأ في إغلاق التكت:', error);
        await interaction.reply({ content: '❌ حدث خطأ في إغلاق التكت.', ephemeral: true });
    }
}

// حذف التكت
async function deleteTicket(interaction) {
    if (!interaction.memberPermissions.has(PermissionsBitField.Flags.Administrator)) {
        return interaction.reply({ content: '❌只有 الأدمن يمكنهم حذف التكت.', ephemeral: true });
    }

    try {
        await interaction.reply({ content: '🗑️ جاري حذف التكت...', ephemeral: false });

        // الانتظار قليلاً ثم الحذف
        setTimeout(async () => {
            try {
                await interaction.channel.delete();
                activeTickets.delete(interaction.channel.id);
            } catch (error) {
                console.error('❌ خطأ في حذف التكت:', error);
            }
        }, 3000);

    } catch (error) {
        console.error('❌ خطأ في حذف التكت:', error);
        await interaction.reply({ content: '❌ حدث خطأ في حذف التكت.', ephemeral: true });
    }
}

// معالجة مراجعة الطلب
async function handleApplicationReview(interaction, action) {
    if (!interaction.memberPermissions.has(PermissionsBitField.Flags.Administrator)) {
        return interaction.reply({ content: '❌ تحتاج صلاحية الأدمن.', ephemeral: true });
    }

    const embed = interaction.message.embeds[0];
    const newEmbed = EmbedBuilder.from(embed)
        .setColor(action === 'accept' ? 0x00FF00 : 0xFF0000)
        .addFields(
            { name: '📊 الحالة', value: action === 'accept' ? 'مقبول' : 'مرفوض', inline: true },
            { name: '👤 المراجع', value: interaction.user.tag, inline: true },
            { name: '⏰ وقت المراجعة', value: new Date().toLocaleString('ar-SA'), inline: true }
        );

    await interaction.message.edit({ 
        embeds: [newEmbed], 
        components: [] 
    });

    await interaction.reply({ 
        content: `✅ تم ${action === 'accept' ? 'قبول' : 'رفض'} الطلب.`, 
        ephemeral: true 
    });
}

// تعيين روم الطلبات
async function setApplicationChannel(interaction) {
    if (!interaction.memberPermissions.has(PermissionsBitField.Flags.Administrator)) {
        return interaction.reply({ content: '❌ تحتاج صلاحية الأدمن.', ephemeral: true });
    }

    const channel = interaction.options.getChannel('channel');
    if (channel.type !== ChannelType.GuildText) {
        return interaction.reply({ content: '❌ يجب اختيار روم نصي.', ephemeral: true });
    }

    botSettings.applicationChannel = channel.id;
    await interaction.reply({ 
        content: `✅ تم تعيين روم الطلبات إلى: ${channel}`,
        ephemeral: true 
    });
}

// تعيين روم التكتات
async function setTicketChannel(interaction) {
    if (!interaction.memberPermissions.has(PermissionsBitField.Flags.Administrator)) {
        return interaction.reply({ content: '❌ تحتاج صلاحية الأدمن.', ephemeral: true });
    }

    const channel = interaction.options.getChannel('channel');
    if (channel.type !== ChannelType.GuildText) {
        return interaction.reply({ content: '❌ يجب اختيار روم نصي.', ephemeral: true });
    }

    botSettings.ticketChannel = channel.id;
    await interaction.reply({ 
        content: `✅ تم تعيين روم التكتات إلى: ${channel}`,
        ephemeral: true 
    });
}

// ✅ تسجيل الدخول (من Secrets في Replit)
client.login(process.env.TOKEN);