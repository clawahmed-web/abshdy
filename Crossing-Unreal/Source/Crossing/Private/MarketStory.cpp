#include "MarketStory.h"

void UMarketStory::SetStage(EMarketStage Next) {
    if (Stage == Next) return;
    Stage = Next;
    OnStageChanged.Broadcast(Stage);
}
bool UMarketStory::ObserveQuarrel() {
    if (Stage != EMarketStage::Arrival) return false;
    SetStage(EMarketStage::Decision);
    return true;
}
bool UMarketStory::ChooseIntervention(bool bIntervene) {
    if (Stage != EMarketStage::Decision) return false;
    SetStage(bIntervene ? EMarketStage::MeetYemen : EMarketStage::MeetAseel);
    return true;
}
void UMarketStory::RestartStory() { SetStage(EMarketStage::Arrival); }
