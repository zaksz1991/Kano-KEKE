using UnityEngine;

/// <summary>
/// Minimal persistent save (PlayerPrefs). Call Save() on shift end / pause.
/// </summary>
public static class SaveService
{
    const string CashKey = "kano_cash";
    const string HighKey = "kano_high";
    const string DayKey = "kano_day";
    const string ClaimKey = "kano_claim";

    public static int LoadCash(int defaultCash = 1500) =>
        PlayerPrefs.GetInt(CashKey, defaultCash);

    public static void SaveCash(int cash)
    {
        PlayerPrefs.SetInt(CashKey, cash);
        int hi = PlayerPrefs.GetInt(HighKey, 0);
        if (cash > hi) PlayerPrefs.SetInt(HighKey, cash);
        PlayerPrefs.Save();
    }

    public static int LoadHighScore() => PlayerPrefs.GetInt(HighKey, 0);

    /// <summary>Daily claim once per calendar day (device local).</summary>
    public static bool TryClaimDaily(int amount, out int newCash)
    {
        string today = System.DateTime.Now.ToString("yyyyMMdd");
        string last = PlayerPrefs.GetString(ClaimKey, "");
        newCash = LoadCash();
        if (last == today) return false;
        newCash += amount;
        PlayerPrefs.SetString(ClaimKey, today);
        SaveCash(newCash);
        return true;
    }

    public static void ResetAll()
    {
        PlayerPrefs.DeleteKey(CashKey);
        PlayerPrefs.DeleteKey(HighKey);
        PlayerPrefs.DeleteKey(ClaimKey);
        PlayerPrefs.Save();
    }
}
