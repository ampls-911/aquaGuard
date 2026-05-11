import torch
import torch.nn as nn

WINDOW = 60
NUM_FEATURES = 14

class WaterStressTransformer(nn.Module):
    def __init__(self,
                 num_features=NUM_FEATURES,
                 d_model=32,
                 nhead=4,
                 num_layers=1,
                 num_govs=20,
                 gov_emb_dim=8,
                 num_classes=4,
                 dropout=0.3,
                 seq_len=WINDOW):
        super().__init__()
        self.gov_embedding = nn.Embedding(num_govs, gov_emb_dim)
        self.input_proj    = nn.Linear(num_features + gov_emb_dim, d_model)
        self.pos_embedding = nn.Embedding(seq_len, d_model)
        encoder_layer      = nn.TransformerEncoderLayer(
                                 d_model=d_model, nhead=nhead,
                                 dim_feedforward=64,
                                 dropout=dropout,
                                 batch_first=True)
        self.transformer   = nn.TransformerEncoder(encoder_layer, num_layers=num_layers)
        self.norm          = nn.LayerNorm(d_model)
        self.classifier    = nn.Sequential(
                                 nn.Linear(d_model, 16),
                                 nn.ReLU(),
                                 nn.Dropout(dropout),
                                 nn.Linear(16, num_classes))

    def forward(self, x, gov_ids):
        B, S, _  = x.shape
        gov_emb  = self.gov_embedding(gov_ids).unsqueeze(1).expand(-1, S, -1)
        x        = torch.cat([x, gov_emb], dim=-1)
        x        = self.input_proj(x)
        positions= torch.arange(S, device=x.device)
        x        = x + self.pos_embedding(positions)
        x        = self.transformer(x)
        x        = self.norm(x[:, -1, :])
        return self.classifier(x)
