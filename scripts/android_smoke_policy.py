"""Pure assertions for emulator transcript evidence (no adb access)."""
def answer_for_turn(ui, question):
    # Only the actual assistant bubble following the latest matching user bubble counts.
    turns=[(n.get("content-desc",""),n.get("text","")) for n in ui
           if n.get("content-desc","").startswith(("User message: ","Assistant message: "))]
    for i in range(len(turns)-1,-1,-1):
        if turns[i][0]=="User message: "+question:
            if i+1<len(turns) and turns[i+1][0].startswith("Assistant message: "):
                return turns[i+1][1]
            return None
    return None
