const {
    Client,
    GatewayIntentBits,
    SlashCommandBuilder,
    REST,
    Routes,
    Events,
    PermissionFlagsBits,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    ChannelType,
    PermissionsBitField
} = require("discord.js");

require('dotenv').config();

// ------- AYARLAR -------
const TOKEN = process.env.TOKEN;
const GUILD_ID = "1261363478221033543";

// Ticket Ayarları
const TICKET_CATEGORY_ID = "KATEGORI_ID_BURAYA"; // Ticket kategorisinin ID'si
const TICKET_CHANNEL_ID = "KANAL_ID_BURAYA"; // Ticket embed'inin atılacağı kanalın ID'si

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

// Slash komutları tanımla
const commands = [
    new SlashCommandBuilder()
        .setName("ticket-setup")
        .setDescription("Ticket sistemini kurar (embed mesajını gönderir)")
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
].map(cmd => cmd.toJSON());

const rest = new REST({ version: "10" }).setToken(TOKEN);

// Komutları Discord'a kaydet
async function registerCommands() {
    try {
        console.log("Komutlar yükleniyor...");
        await rest.put(
            Routes.applicationGuildCommands(client.user.id, GUILD_ID),
            { body: commands }
        );
        console.log("✅ Komutlar başarıyla yüklendi.");
    } catch (error) {
        console.error("❌ Komut yükleme hatası:", error);
    }
}

// Bot hazır olduğunda
client.once("ready", async () => {
    console.log(`✅ Bot aktif: ${client.user.tag}`);
    await registerCommands();
});

// Slash komutlarını işle
client.on(Events.InteractionCreate, async (interaction) => {
    // Slash komutları
    if (interaction.isChatInputCommand()) {
        
        // /ticket-setup komutu
        if (interaction.commandName === "ticket-setup") {
            if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
                return interaction.reply({
                    content: "❌ Bu komutu sadece yöneticiler kullanabilir!",
                    ephemeral: true
                });
            }

            const ticketEmbed = new EmbedBuilder()
                .setTitle("Ticket açma")
                .setDescription("Sunucu içerisinde bir sorunun varsa aşağıdaki butona tıklayarak ticket açabilirsin.")
                .setImage("https://media1.tenor.com/m/_iKuQ7AXAJgAAAAC/ddlc-yuri.gif")
                .setColor("#00FF00");

             const ticketButton = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId("ticket_open")
                        .setLabel("ticket")
                        .setEmoji("📩")
                        .setStyle(ButtonStyle.Primary)
                );


            try {
                const channel = await client.channels.fetch(TICKET_CHANNEL_ID);
                await channel.send({
                    embeds: [ticketEmbed],
                    components: [ticketButton]
                });

                await interaction.reply({
                    content: "✅ Ticket sistemi başarıyla kuruldu!",
                    ephemeral: true
                });
            } catch (error) {
                console.error("Ticket setup hatası:", error);
                await interaction.reply({
                    content: "❌ Ticket sistemi kurulamadı! Kanal ID'sini kontrol et.",
                    ephemeral: true
                });
            }
        }
    }

    // Buton tıklamaları
    if (interaction.isButton()) {
        
        // Ticket aç butonu
        if (interaction.customId === "ticket_open") {
            const modal = new ModalBuilder()
                .setCustomId("ticket_modal")
                .setTitle("Ticket açılması");

            const reasonInput = new TextInputBuilder()
                .setCustomId("ticket_reason")
                .setLabel("Ticket açma sebebin nedir?")
                .setStyle(TextInputStyle.Paragraph)
                .setRequired(true)
                .setMaxLength(500);

            const row = new ActionRowBuilder().addComponents(reasonInput);
            modal.addComponents(row);

            await interaction.showModal(modal);
        }

        // Kilitle butonu
        if (interaction.customId === "ticket_lock") {
            if (!interaction.member.permissions.has(PermissionFlagsBits.ManageChannels)) {
                return interaction.reply({
                    content: "❌ Bu butonu kullanmak için yetkin yok!",
                    ephemeral: true
                });
            }

            try {
                await interaction.channel.permissionOverwrites.edit(interaction.guild.id, {
                    SendMessages: false
                });

                await interaction.reply({
                    content: "🔒 Ticket kanalı kilitlendi. Artık kimse mesaj gönderemez.",
                    ephemeral: false
                });
            } catch (error) {
                console.error("Kilitleme hatası:", error);
                await interaction.reply({
                    content: "❌ Kanal kilitlenemedi!",
                    ephemeral: true
                });
            }
        }

        // Aç butonu
        if (interaction.customId === "ticket_unlock") {
            if (!interaction.member.permissions.has(PermissionFlagsBits.ManageChannels)) {
                return interaction.reply({
                    content: "❌ Bu butonu kullanmak için yetkin yok!",
                    ephemeral: true
                });
            }

            try {
                await interaction.channel.permissionOverwrites.edit(interaction.guild.id, {
                    SendMessages: null
                });

                await interaction.reply({
                    content: "🔓 Ticket kanalı açıldı. Artık mesaj gönderilebilir.",
                    ephemeral: false
                });
            } catch (error) {
                console.error("Açma hatası:", error);
                await interaction.reply({
                    content: "❌ Kanal açılamadı!",
                    ephemeral: true
                });
            }
        }

        // Sil butonu
        if (interaction.customId === "ticket_delete") {
            if (!interaction.member.permissions.has(PermissionFlagsBits.ManageChannels)) {
                return interaction.reply({
                    content: "❌ Bu butonu kullanmak için yetkin yok!",
                    ephemeral: true
                });
            }

            await interaction.reply({
                content: "🗑️ Ticket kanalı 5 saniye içinde silinecek...",
                ephemeral: false
            });

            setTimeout(async () => {
                try {
                    await interaction.channel.delete();
                } catch (error) {
                    console.error("Silme hatası:", error);
                }
            }, 5000);
        }
    }

    // Modal gönderimi
    if (interaction.isModalSubmit()) {
        if (interaction.customId === "ticket_modal") {
            const reason = interaction.fields.getTextInputValue("ticket_reason");
            const user = interaction.user;

            try {
                // Ticket kanalı oluştur
                const ticketChannel = await interaction.guild.channels.create({
                    name: `ticket-bot-${user.username}`,
                    type: ChannelType.GuildText,
                    parent: TICKET_CATEGORY_ID,
                    permissionOverwrites: [
                        {
                            id: interaction.guild.id,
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

                // Ticket embed'i oluştur
                const ticketEmbed = new EmbedBuilder()
                    .setTitle("Yeni bir ticket")
                    .setDescription(
                        `Yeni bir ticket açıldı\n\n` +
                        `**Açan:** ${user}\n` +
                        `**Açma sebebi:** ${reason}`
                    )
                    .setColor("#FF0000")
                    .setTimestamp();

                // Butonlar
                const buttons = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId("ticket_lock")
                            .setLabel("Kilitle")
                            .setStyle(ButtonStyle.Secondary)
                            .setEmoji("🔒"),
                        new ButtonBuilder()
                            .setCustomId("ticket_unlock")
                            .setLabel("Aç")
                            .setStyle(ButtonStyle.Success)
                            .setEmoji("🔓"),
                        new ButtonBuilder()
                            .setCustomId("ticket_delete")
                            .setLabel("Sil")
                            .setStyle(ButtonStyle.Danger)
                            .setEmoji("🗑️")
                    );

                await ticketChannel.send({
                    content: `${user}`,
                    embeds: [ticketEmbed],
                    components: [buttons]
                });

                await interaction.reply({
                    content: `✅ Ticket'ın oluşturuldu! ${ticketChannel}`,
                    ephemeral: true
                });

            } catch (error) {
                console.error("Ticket oluşturma hatası:", error);
                await interaction.reply({
                    content: "❌ Ticket oluşturulamadı! Bot yetkilerini ve kategori ID'sini kontrol et.",
                    ephemeral: true
                });
            }
        }
    }
});

// Hata yakalama
client.on('error', error => {
    console.error('Bot hatası:', error);
});

process.on('unhandledRejection', error => {
    console.error('Yakalanmamış hata:', error);
});

client.login(TOKEN);
