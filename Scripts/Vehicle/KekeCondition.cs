using System;
using UnityEngine;

/// <summary>
/// Vehicle "corrosion" / wear: body & engine degrade from crashes and time.
/// At high wear, cut max speed. Repair at workshop trigger or menu.
/// </summary>
public class KekeCondition : MonoBehaviour
{
    public KekeController keke;
    [Range(0f, 100f)] public float bodyHealth = 100f;
    [Range(0f, 100f)] public float engineHealth = 100f;

    public float idleCorrosionPerMin = 0.4f; // slow wear while shifting
    public float crashBodyMul = 1.2f;
    public float crashEngineMul = 0.8f;

    public event Action<float, float> OnConditionChanged;
    public event Action<string> OnToast;

    float _baseMax = -1f;

    void Start()
    {
        if (!keke) keke = GetComponent<KekeController>();
        if (keke) _baseMax = keke.maxSpeed;
    }

    void Update()
    {
        // Light corrosion over time during a shift
        float d = idleCorrosionPerMin / 60f * Time.deltaTime;
        if (d > 0f)
        {
            bodyHealth = Mathf.Max(0f, bodyHealth - d * 0.5f);
            engineHealth = Mathf.Max(0f, engineHealth - d);
            ApplySpeedCap();
        }
    }

    public void ApplyCrashDamage(float speed)
    {
        float dmg = 4f + Mathf.Min(18f, speed * 0.5f);
        bodyHealth = Mathf.Max(0f, bodyHealth - dmg * crashBodyMul);
        engineHealth = Mathf.Max(0f, engineHealth - dmg * crashEngineMul);
        OnConditionChanged?.Invoke(bodyHealth, engineHealth);
        ApplySpeedCap();
        OnToast?.Invoke("Condition B" + Mathf.RoundToInt(bodyHealth) + " E" + Mathf.RoundToInt(engineHealth));
    }

    void ApplySpeedCap()
    {
        if (!keke) return;
        if (_baseMax < 0f) _baseMax = keke.maxSpeed;
        float factor = Mathf.Lerp(0.45f, 1f, engineHealth / 100f);
        keke.maxSpeed = _baseMax * factor;
    }

    public void RepairFull()
    {
        bodyHealth = 100f;
        engineHealth = 100f;
        ApplySpeedCap();
        OnConditionChanged?.Invoke(bodyHealth, engineHealth);
        OnToast?.Invoke("Keke repaired");
    }
}
