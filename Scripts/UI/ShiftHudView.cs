using UnityEngine;
using UnityEngine.UI;
using TMPro;

/// <summary>
/// Optional HUD: assign TMP or legacy Text. Works with either.
/// </summary>
public class ShiftHudView : MonoBehaviour
{
    public ShiftPassengerHold shift;
    public KekeController keke;
    public Text cashText;
    public Text speedText;
    public Text paxText;
    public Text toastText;
    public TMP_Text cashTMP;
    public TMP_Text speedTMP;
    public TMP_Text paxTMP;
    public TMP_Text toastTMP;

    float _toastUntil;

    void OnEnable()
    {
        if (shift != null)
        {
            shift.OnCashChanged += _ => Refresh();
            shift.OnBoardChanged += Refresh;
            shift.OnToast += ShowToast;
        }
    }

    void Update()
    {
        Refresh();
        if (toastText && Time.time > _toastUntil) toastText.text = "";
        if (toastTMP && Time.time > _toastUntil) toastTMP.text = "";
    }

    void Refresh()
    {
        if (!shift) return;
        string cash = "₦" + shift.cash;
        string pax = "PAX " + shift.Count + "/" + shift.capacity;
        string spd = keke ? Mathf.RoundToInt(keke.CurrentSpeed * 3.6f) + " km/h" : "";
        if (cashText) cashText.text = cash;
        if (paxText) paxText.text = pax;
        if (speedText) speedText.text = spd;
        if (cashTMP) cashTMP.text = cash;
        if (paxTMP) paxTMP.text = pax;
        if (speedTMP) speedTMP.text = spd;
    }

    void ShowToast(string msg)
    {
        _toastUntil = Time.time + 2.5f;
        if (toastText) toastText.text = msg;
        if (toastTMP) toastTMP.text = msg;
    }
}
